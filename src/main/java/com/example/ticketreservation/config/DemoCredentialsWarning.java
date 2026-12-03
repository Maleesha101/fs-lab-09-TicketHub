package com.example.ticketreservation.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class DemoCredentialsWarning implements CommandLineRunner {

	private static final Logger log = LoggerFactory.getLogger(DemoCredentialsWarning.class);

	@Value("${app.jwt.secret:TicketReservationLab09SecretKeyForHS384Sign!!!!!}")
	private String jwtSecret;

	@Value("${app.seed.enabled:true}")
	private boolean seedEnabled;

	@Override
	public void run(String... args) {
		if (seedEnabled) {
			log.warn("Demo seed data is ENABLED (SEED_ENABLED=true). Default accounts admin/admin123, organizer/organizer123, customer/customer123 are active. Set SEED_ENABLED=false before public exposure.");
		}
		if (jwtSecret.contains("TicketReservationLab09")) {
			log.warn("Default JWT secret in use. Override with JWT_SECRET env var before production. Default is lab-only.");
		}
	}
}