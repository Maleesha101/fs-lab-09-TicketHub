package com.example.ticketreservation.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class JwtSecretValidator implements CommandLineRunner {

	private static final Logger log = LoggerFactory.getLogger(JwtSecretValidator.class);
	private static final int MIN_SECRET_LENGTH = 48;
	private static final int MAX_SECRET_LENGTH = 63;

	private final String jwtSecret;

	public JwtSecretValidator(@Value("${app.jwt.secret}") String jwtSecret) {
		this.jwtSecret = jwtSecret;
	}

	@Override
	public void run(String... args) {
		int length = jwtSecret.length();
		if (length < MIN_SECRET_LENGTH || length > MAX_SECRET_LENGTH) {
			log.warn("JWT_SECRET length is {} chars; must be {}-{} chars for HS384 signing. Failing fast.", length, MIN_SECRET_LENGTH, MAX_SECRET_LENGTH);
			throw new IllegalStateException("JWT secret must be " + MIN_SECRET_LENGTH + " to " + MAX_SECRET_LENGTH + " chars; got " + length);
		}
		log.info("JWT secret length OK: {} chars", length);
	}
}