package com.example.ticketreservation.config;

import com.example.ticketreservation.model.AppUser;
import com.example.ticketreservation.model.Event;
import com.example.ticketreservation.model.Role;
import com.example.ticketreservation.model.Reservation;
import com.example.ticketreservation.repository.EventRepository;
import com.example.ticketreservation.repository.ReservationRepository;
import com.example.ticketreservation.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;

@Component
public class DataLoader implements CommandLineRunner {

	private final UserRepository userRepository;
	private final EventRepository eventRepository;
	private final ReservationRepository reservationRepository;
	private final PasswordEncoder passwordEncoder;

	public DataLoader(UserRepository userRepository, EventRepository eventRepository,
			ReservationRepository reservationRepository, PasswordEncoder passwordEncoder) {
		this.userRepository = userRepository;
		this.eventRepository = eventRepository;
		this.reservationRepository = reservationRepository;
		this.passwordEncoder = passwordEncoder;
	}

	@Override
	public void run(String... args) {
		// Only load seed data if app.seed.enabled is true (default)
		if (Boolean.getBoolean("app.seed.enabled") == false) {
			return;
		}

		if (userRepository.count() > 0 || eventRepository.count() > 0 || reservationRepository.count() > 0) {
			return;
		}

		AppUser admin = new AppUser();
		admin.setUsername("admin");
		admin.setPasswordHash(passwordEncoder.encode("admin123"));
		admin.setFullName("System Administrator");
		admin.setRole(Role.ADMIN);
		admin.setCreatedAt(Instant.now());
		userRepository.save(admin);

		AppUser organizer = new AppUser();
		organizer.setUsername("organizer");
		organizer.setPasswordHash(passwordEncoder.encode("organizer123"));
		organizer.setFullName("Event Organizer");
		organizer.setRole(Role.ORGANIZER);
		organizer.setCreatedAt(Instant.now());
		userRepository.save(organizer);

		AppUser customer = new AppUser();
		customer.setUsername("customer");
		customer.setPasswordHash(passwordEncoder.encode("customer123"));
		customer.setFullName("Sample Customer");
		customer.setRole(Role.CUSTOMER);
		customer.setCreatedAt(Instant.now());
		userRepository.save(customer);

		// Seed data: two events owned by organizer
		Instant now = Instant.now();
		Event e1 = new Event();
		e1.setName("Colombo Rock Night");
		e1.setDescription("Rock music concert at Sugathadasa Stadium");
		e1.setVenue("Sugathadasa Stadium");
		e1.setEventDate(LocalDateTime.now().plusDays(10));
		e1.setTotalSeats(100);
		e1.setAvailableSeats(100);
		e1.setTicketPrice(new BigDecimal("2500.00"));
		e1.setOrganizerUsername("organizer");
		e1.setCreatedAt(now);
		eventRepository.save(e1);

		Event e2 = new Event();
		e2.setName("Kelaniya Tech Summit");
		e2.setDescription("Tech summit at University of Kelaniya Auditorium");
		e2.setVenue("University of Kelaniya Auditorium");
		e2.setEventDate(LocalDateTime.now().plusDays(25));
		e2.setTotalSeats(50);
		e2.setAvailableSeats(50);
		e2.setTicketPrice(new BigDecimal("1500.00"));
		e2.setOrganizerUsername("organizer");
		e2.setCreatedAt(now);
		eventRepository.save(e2);
	}
}