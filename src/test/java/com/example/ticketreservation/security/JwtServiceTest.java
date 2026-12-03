package com.example.ticketreservation.security;

import com.example.ticketreservation.model.AppUser;
import com.example.ticketreservation.model.Role;
import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtServiceTest {

	JwtService jwtService;

	JwtServiceTest() {
		// secret = 50 chars, valid for HS384
		String secret = "TicketReservationLab09SecretKeyForHS384Sign!!!!!";
		this.jwtService = new JwtService(secret, 3600000);
	}

	@Test
	void validToken_shouldParseUsernameAndRole() {
		AppUser user = new AppUser();
		user.setUsername("testuser");
		user.setFullName("Test User");
		user.setRole(Role.CUSTOMER);
		user.setCreatedAt(Instant.now());

		String token = jwtService.generateToken(user);

		assertThat(jwtService.extractUsername(token)).isEqualTo("testuser");
		assertThat(jwtService.extractRole(token)).isEqualTo(Role.CUSTOMER);
		assertThat(jwtService.isTokenValid(token, org.springframework.security.core.userdetails.User
				.withUsername("testuser").password("x").roles("CUSTOMER").build())).isTrue();
	}

	@Test
	void tamperedToken_shouldBeRejected() {
		AppUser user = new AppUser();
		user.setUsername("testuser");
		user.setFullName("Test User");
		user.setRole(Role.CUSTOMER);
		user.setCreatedAt(Instant.now());

		String token = jwtService.generateToken(user);
		String tampered = token.substring(0, token.length() - 1) + "x";

		assertThatThrownBy(() -> jwtService.extractUsername(tampered))
				.isInstanceOf(io.jsonwebtoken.JwtException.class);
	}

	@Test
	void expiredToken_shouldBeDetected() {
		// Use a short expiration (10ms) and wait enough time for it to expire
		JwtService shortLived = new JwtService(
				"TicketReservationLab09SecretKeyForHS384Sign!!!!!",
				10); // 10ms expiry

		AppUser user = new AppUser();
		user.setUsername("testuser");
		user.setFullName("Test User");
		user.setRole(Role.CUSTOMER);
		user.setCreatedAt(Instant.now());

		String token = shortLived.generateToken(user);

		// Wait for token to expire (10ms + buffer)
		try { Thread.sleep(50); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }

		assertThat(shortLived.isTokenValid(token, org.springframework.security.core.userdetails.User
				.withUsername("testuser").password("x").roles("CUSTOMER").build())).isFalse();
	}

	@Test
	void roleClaim_shouldBePreservedInToken() {
		AppUser admin = new AppUser();
		admin.setUsername("admin");
		admin.setFullName("Admin");
		admin.setRole(Role.ADMIN);
		admin.setCreatedAt(Instant.now());

		String token = jwtService.generateToken(admin);

		assertThat(jwtService.extractRole(token)).isEqualTo(Role.ADMIN);
	}
}