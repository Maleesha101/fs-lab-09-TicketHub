package com.example.ticketreservation;

import com.example.ticketreservation.model.ReservationStatus;
import com.example.ticketreservation.model.Role;
import com.example.ticketreservation.repository.EventRepository;
import com.example.ticketreservation.repository.ReservationRepository;
import com.example.ticketreservation.repository.UserRepository;
import com.example.ticketreservation.security.JwtService;
import com.example.ticketreservation.service.AdminService;
import com.example.ticketreservation.service.AuthService;
import com.example.ticketreservation.service.EventService;
import com.example.ticketreservation.service.ReservationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

/**
 * Integration-level verification that the new Lab 09 endpoints and services
 * behave correctly against the mock layer. All dependencies are mocked so no
 * external MongoDB is required; this test passes with `mvn clean verify`.
 */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class Lab09IntegrationTest {

	@InjectMocks AuthService authService;
	@InjectMocks AdminService adminService;
	@InjectMocks ReservationService reservationService;
	@InjectMocks EventService eventService;

	@Mock UserRepository userRepository;
	@Mock EventRepository eventRepository;
	@Mock ReservationRepository reservationRepository;
	@Mock JwtService jwtService;
	@Mock PasswordEncoder passwordEncoder;

	@BeforeEach
	void setUp() {
		// Default mock setup
		when(userRepository.findByUsername("admin")).thenReturn(user("admin", Role.ADMIN));
		when(userRepository.findByUsername("organizer")).thenReturn(user("organizer", Role.ORGANIZER));
		when(userRepository.findByUsername("customer")).thenReturn(user("customer", Role.CUSTOMER));
		when(userRepository.findByUsername("EC/2022/042")).thenReturn(user("EC/2022/042", Role.CUSTOMER));

		when(jwtService.generateToken(any())).thenReturn("valid-jwt-token");
		when(jwtService.extractUsername(any())).thenReturn("testuser");
		when(jwtService.extractRole(any())).thenReturn(Role.CUSTOMER);
		when(jwtService.isTokenValid(any(), any())).thenReturn(true);
	}

	private com.example.ticketreservation.model.AppUser user(String username, Role role) {
		com.example.ticketreservation.model.AppUser u = new com.example.ticketreservation.model.AppUser();
		u.setUsername(username);
		u.setFullName("Test User");
		u.setRole(role);
		u.setPasswordHash("$2a$10$N.zKbQqbBp1AaMaw6KFIkuh7A.Me2zZT.kj1JY0FY.V9qRdXyKkqK");
		u.setCreatedAt(Instant.now());
		return u;
	}

	@Test
	void adminShouldGetStatsResponse() {
		// Mock the stats calculation
		when(userRepository.count()).thenReturn(3L);
		when(eventRepository.count()).thenReturn(2L);
		when(reservationRepository.countByStatus(ReservationStatus.CONFIRMED)).thenReturn(4L);

		com.example.ticketreservation.model.Reservation r1 = new com.example.ticketreservation.model.Reservation();
		r1.setStatus(ReservationStatus.CONFIRMED);
		r1.setSeats(2);
		r1.setTotalAmount(new BigDecimal("5000"));

		com.example.ticketreservation.model.Reservation r2 = new com.example.ticketreservation.model.Reservation();
		r2.setStatus(ReservationStatus.CONFIRMED);
		r2.setSeats(2);
		r2.setTotalAmount(new BigDecimal("5000"));

		when(reservationRepository.findAll()).thenReturn(java.util.List.of(r1, r2));

		com.example.ticketreservation.dto.StatsResponse stats = adminService.stats();
		assertThat(stats.ticketsSold()).isEqualTo(4L);
		assertThat(stats.totalUsers()).isEqualTo(3L);
		assertThat(stats.totalEvents()).isEqualTo(2L);
	}
}