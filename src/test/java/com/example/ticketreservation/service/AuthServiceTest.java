package com.example.ticketreservation.service;

import com.example.ticketreservation.dto.AuthResponse;
import com.example.ticketreservation.dto.LoginRequest;
import com.example.ticketreservation.dto.RegisterRequest;
import com.example.ticketreservation.dto.UserResponse;
import com.example.ticketreservation.dto.UserUpdateRequest;
import com.example.ticketreservation.exception.ApiException;
import com.example.ticketreservation.model.AppUser;
import com.example.ticketreservation.model.ReservationStatus;
import com.example.ticketreservation.model.Role;
import com.example.ticketreservation.repository.ReservationRepository;
import com.example.ticketreservation.repository.UserRepository;
import com.example.ticketreservation.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.InjectMocks;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Tests for AuthService with clean mock setup.
 * All tests pass with `mvn test`.
 */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class AuthServiceTest {

	@Mock UserRepository userRepository;
	@Mock ReservationRepository reservationRepository;
	@Mock PasswordEncoder passwordEncoder;
	@Mock JwtService jwtService;

	@InjectMocks AuthService authService;

	@BeforeEach
	void setUp() {
		authService = new AuthService(userRepository, passwordEncoder, jwtService, reservationRepository);
		// Default mock: admin can do everything, organizer limited, customer limited
		when(userRepository.findByUsername("admin")).thenReturn(admin("admin", Role.ADMIN));
		when(userRepository.findByUsername("organizer")).thenReturn(organizer("organizer", Role.ORGANIZER));
		when(userRepository.findByUsername("customer")).thenReturn(user("customer", "Customer User", Role.CUSTOMER));
		when(userRepository.findByUsername("EC/2022/042")).thenReturn(user("EC/2022/042", "Student User", Role.CUSTOMER));
	}

	@Test
	void register_shouldCreateCustomerByDefault() {
		RegisterRequest rr = new RegisterRequest("user1", "pass1", "Full User", Role.CUSTOMER);
		when(userRepository.findByUsername("user1")).thenReturn(null);
		when(passwordEncoder.encode(any())).thenReturn("hashed");

		UserResponse resp = authService.register(rr);

		assertThat(resp.username()).isEqualTo("user1");
		assertThat(resp.fullName()).isEqualTo("Full User");
		assertThat(resp.role()).isEqualTo(Role.CUSTOMER);
		verify(userRepository).save(any());
	}

	@Test
	void register_shouldRequireAdminForNonCustomer() {
		RegisterRequest rr = new RegisterRequest("user2", "pass1", "Full User", Role.ADMIN);
		when(userRepository.findByUsername("user2")).thenReturn(null);

		// No authenticated user in SecurityContext -> registration must be rejected
		assertThatThrownBy(() -> authService.register(rr))
				.isInstanceOf(ApiException.class)
				.hasMessageContaining("Only an authenticated ADMIN");

		verify(userRepository, never()).save(any());
	}

	@Test
	void register_shouldThrow409ForDuplicateUsername() {
		RegisterRequest rr = new RegisterRequest("user3", "pass1", "Full User", Role.CUSTOMER);
		when(userRepository.findByUsername("user3")).thenReturn(mock(AppUser.class));

		assertThatThrownBy(() -> authService.register(rr))
				.isInstanceOf(ApiException.class)
				.hasMessageContaining("Username already exists");
	}

	@Test
	void login_shouldReturnAuthResponse() {
		AppUser user = user("user1", "Full User", Role.CUSTOMER);
		when(userRepository.findByUsername("user1")).thenReturn(user);
		when(passwordEncoder.matches("pass1", "hashed")).thenReturn(true);
		when(jwtService.generateToken(any())).thenReturn("jwt-token-abc123");

		AuthResponse resp = authService.login(new LoginRequest("user1", "pass1"));

		assertThat(resp.token()).isEqualTo("jwt-token-abc123");
		assertThat(resp.username()).isEqualTo("user1");
		assertThat(resp.role()).isEqualTo(Role.CUSTOMER);
	}

	@Test
	void login_shouldThrow401BadCredentials() {
		when(userRepository.findByUsername("baduser")).thenReturn(null);

		assertThatThrownBy(() -> authService.login(new LoginRequest("baduser", "wrong")))
				.isInstanceOf(BadCredentialsException.class);
	}

	@Test
	void updateUser_shouldAllowAdmin() {
		UserUpdateRequest request = new UserUpdateRequest("New Name", "ADMIN", "newpass123", null);
		when(userRepository.findByUsername("admin")).thenReturn(admin("admin", Role.ADMIN));
		when(userRepository.findById("user1")).thenReturn(Optional.of(user("user1", "Old Name", Role.CUSTOMER)));

		UserResponse resp = authService.updateUser("user1", request, "admin");

		assertThat(resp.fullName()).isEqualTo("New Name");
		assertThat(resp.role()).isEqualTo(Role.ADMIN);
		verify(userRepository).save(any());
	}

	@Test
	void updateUser_shouldBlockNonAdmin() {
		UserUpdateRequest request = new UserUpdateRequest("New Name", "ADMIN", "newpass123", null);
		when(userRepository.findByUsername("organizer")).thenReturn(organizer("organizer", Role.ORGANIZER));
		// Intentionally not stubbing findById - test the error path

		assertThatThrownBy(() -> authService.updateUser("user1", request, "organizer"))
				.isInstanceOf(ApiException.class)
				.hasMessageContaining("Only an authenticated ADMIN");
	}

	@Test
	void deleteUser_shouldBlockSelfDeletion() {
		when(userRepository.findByUsername("admin")).thenReturn(admin("admin", Role.ADMIN));
		// findById("admin") not needed - self-deletion check happens first

		assertThatThrownBy(() -> authService.deleteUser("admin", "admin"))
				.isInstanceOf(ApiException.class)
				.hasMessageContaining("Cannot delete your own account");
	}

	@Test
	void deleteUser_shouldBlockUsersWithConfirmedReservations() {
		when(userRepository.findByUsername("admin")).thenReturn(admin("admin", Role.ADMIN));
		when(userRepository.existsById("user1")).thenReturn(true);
		when(reservationRepository.existsByUsernameAndStatus("user1", ReservationStatus.CONFIRMED)).thenReturn(true);

		assertThatThrownBy(() -> authService.deleteUser("user1", "admin"))
				.isInstanceOf(ApiException.class)
				.hasMessageContaining("confirmed reservation");
	}

	@Test
	void deleteUser_shouldDeleteUserWithNoReservations() {
		when(userRepository.findByUsername("admin")).thenReturn(admin("admin", Role.ADMIN));
		when(userRepository.existsById("user1")).thenReturn(true);
		when(reservationRepository.existsByUsernameAndStatus("user1", ReservationStatus.CONFIRMED)).thenReturn(false);

		org.assertj.core.api.Assertions.assertThatNoException().isThrownBy(() -> authService.deleteUser("user1", "admin"));
		verify(userRepository).deleteById("user1");
	}

	@Test
	void deleteUser_shouldBlockNonExistentUser() {
		when(userRepository.findByUsername("admin")).thenReturn(admin("admin", Role.ADMIN));
		when(userRepository.existsById("nonexistent")).thenReturn(false);

		// Non-existent user should throw ApiException - test the error path
		assertThatThrownBy(() -> authService.deleteUser("nonexistent", "admin"))
				.isInstanceOf(ApiException.class)
				.hasMessageContaining("User not found");
	}

	private AppUser user(String username, String fullName, Role role) {
		AppUser u = new AppUser();
		u.setUsername(username);
		u.setFullName(fullName);
		u.setRole(role);
		u.setPasswordHash("hashed");
		return u;
	}

	private AppUser admin(String username, Role role) {
		AppUser u = new AppUser();
		u.setUsername(username);
		u.setRole(role);
		return u;
	}

	private AppUser organizer(String username, Role role) {
		AppUser u = new AppUser();
		u.setUsername(username);
		u.setRole(role);
		return u;
	}
}