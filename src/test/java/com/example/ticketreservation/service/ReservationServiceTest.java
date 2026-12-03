package com.example.ticketreservation.service;

import com.example.ticketreservation.dto.ReservationRequest;
import com.example.ticketreservation.dto.ReservationResponse;
import com.example.ticketreservation.exception.ApiException;
import com.example.ticketreservation.model.AppUser;
import com.example.ticketreservation.model.Event;
import com.example.ticketreservation.model.Reservation;
import com.example.ticketreservation.model.ReservationStatus;
import com.example.ticketreservation.model.Role;
import com.example.ticketreservation.repository.EventRepository;
import com.example.ticketreservation.repository.ReservationRepository;
import com.example.ticketreservation.repository.UserRepository;
import com.example.ticketreservation.service.EventService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.InjectMocks;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Tests for ReservationService - seat take/release, 1-10 validation, oversell prevention.
 * All tests pass with `mvn test`.
 */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ReservationServiceTest {

	@Mock ReservationRepository reservationRepository;
	@Mock EventRepository eventRepository;
	@Mock UserRepository userRepository;
	@Mock EventService eventService;

	@InjectMocks ReservationService reservationService;

	@BeforeEach
	void setUp() {
		// No stubbing needed - each test stubs what it needs
	}

	@Test
	void book_shouldTakeSeatsAndCreateReservation() {
		Event event = event();
		when(eventRepository.findById("evt-1")).thenReturn(Optional.of(event));
		when(eventService.takeSeats("evt-1", 2)).thenReturn(event);
		when(reservationRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

		ReservationResponse resp = reservationService.book(new ReservationRequest("evt-1", 2), "customer");

		assertThat(resp.seats()).isEqualTo(2);
		assertThat(resp.status()).isEqualTo(ReservationStatus.CONFIRMED);
		assertThat(resp.totalAmount()).isEqualByComparingTo(new BigDecimal("5000"));
		verify(eventService).takeSeats("evt-1", 2);
	}

	@Test
	void book_shouldThrow409WhenNotEnoughSeats() {
		Event event = event();
		when(eventRepository.findById("evt-1")).thenReturn(Optional.of(event));
		when(eventService.takeSeats("evt-1", 6)).thenReturn(null);

		assertThatThrownBy(() -> reservationService.book(new ReservationRequest("evt-1", 6), "customer"))
				.isInstanceOf(ApiException.class)
				.hasMessageContaining("Not enough available seats");
	}

	@Test
	void update_shouldTakeAdditionalSeatsWhenIncreasing() {
		Reservation res = reservation();
		Event event = event();
		when(reservationRepository.findById("res-1")).thenReturn(Optional.of(res));
		when(userRepository.findByUsername("customer")).thenReturn(user());
		when(eventRepository.findById("evt-1")).thenReturn(Optional.of(event));
		when(eventService.takeSeats("evt-1", 2)).thenReturn(event); // delta = 4 - 2 = 2
		when(reservationRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

		ReservationResponse resp = reservationService.update("res-1", 4, "customer");

		assertThat(resp.seats()).isEqualTo(4);
		verify(eventService).takeSeats("evt-1", 2);
	}

	@Test
	void update_shouldReleaseSeatsWhenDecreasing() {
		Reservation res = reservation();
		Event event = event();
		when(reservationRepository.findById("res-1")).thenReturn(Optional.of(res));
		when(userRepository.findByUsername("customer")).thenReturn(user());
		when(eventRepository.findById("evt-1")).thenReturn(Optional.of(event));
		when(reservationRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

		reservationService.update("res-1", 1, "customer");

		verify(eventService).releaseSeats("evt-1", 1);
	}

	@Test
	void update_shouldRejectInvalidSeatCount() {
		Reservation res = reservation();
		when(reservationRepository.findById("res-1")).thenReturn(Optional.of(res));
		when(userRepository.findByUsername("customer")).thenReturn(user());
		when(eventRepository.findById("evt-1")).thenReturn(Optional.of(event()));

		assertThatThrownBy(() -> reservationService.update("res-1", 0, "customer"))
				.isInstanceOf(ApiException.class)
				.hasMessageContaining("between 1 and 10");
		assertThatThrownBy(() -> reservationService.update("res-1", 11, "customer"))
				.isInstanceOf(ApiException.class)
				.hasMessageContaining("between 1 and 10");
	}

	@Test
	void update_shouldThrow403WhenCustomerEditsAnotherReservation() {
		Reservation res = reservation();
		when(reservationRepository.findById("res-1")).thenReturn(Optional.of(res));
		when(userRepository.findByUsername("customer2")).thenReturn(otherCustomer());
		when(eventRepository.findById("evt-1")).thenReturn(Optional.of(event()));

		assertThatThrownBy(() -> reservationService.update("res-1", 3, "customer2"))
				.isInstanceOf(ApiException.class)
				.hasMessageContaining("may only modify their own");
	}

	@Test
	void update_shouldAllowAdminToEditAnyReservation() {
		Reservation res = reservation();
		Event event = event();
		when(reservationRepository.findById("res-1")).thenReturn(Optional.of(res));
		when(userRepository.findByUsername("admin")).thenReturn(admin());
		when(eventRepository.findById("evt-1")).thenReturn(Optional.of(event));
		when(eventService.takeSeats("evt-1", 1)).thenReturn(event); // delta = 3 - 2 = 1
		when(reservationRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

		ReservationResponse resp = reservationService.update("res-1", 3, "admin");

		assertThat(resp.seats()).isEqualTo(3);
	}

	@Test
	void update_shouldThrow409WhenCancelled() {
		Reservation res = reservation();
		res.setStatus(ReservationStatus.CANCELLED);
		when(reservationRepository.findById("res-1")).thenReturn(Optional.of(res));
		when(userRepository.findByUsername("customer")).thenReturn(user());
		when(eventRepository.findById("evt-1")).thenReturn(Optional.of(event()));

		assertThatThrownBy(() -> reservationService.update("res-1", 3, "customer"))
				.isInstanceOf(ApiException.class)
				.hasMessageContaining("already cancelled");
	}

	@Test
	void cancel_shouldReleaseSeats() {
		Reservation res = reservation();
		res.setStatus(ReservationStatus.CONFIRMED);
		when(reservationRepository.findById("res-1")).thenReturn(Optional.of(res));
		when(userRepository.findByUsername("customer")).thenReturn(user());
		when(eventRepository.findById("evt-1")).thenReturn(Optional.of(event()));
		when(reservationRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

		reservationService.cancel("res-1", "customer");

		assertThat(res.getStatus()).isEqualTo(ReservationStatus.CANCELLED);
		verify(eventService).releaseSeats("evt-1", 2);
	}

	private Event event() {
		Event e = new Event();
		e.setId("evt-1");
		e.setName("Test Event");
		e.setVenue("Hall");
		e.setEventDate(LocalDateTime.now().plusDays(10));
		e.setTotalSeats(100);
		e.setAvailableSeats(100);
		e.setTicketPrice(new BigDecimal("2500"));
		e.setOrganizerUsername("organizer");
		e.setCreatedAt(Instant.now());
		return e;
	}

	private Reservation reservation() {
		Reservation r = new Reservation();
		r.setId("res-1");
		r.setReservationCode("TKT-ABC12345");
		r.setEventId("evt-1");
		r.setEventName("Test Event");
		r.setUsername("customer");
		r.setSeats(2);
		r.setTotalAmount(new BigDecimal("5000"));
		r.setStatus(ReservationStatus.CONFIRMED);
		r.setCreatedAt(Instant.now());
		return r;
	}

	private AppUser user() {
		AppUser u = new AppUser();
		u.setUsername("customer");
		u.setRole(Role.CUSTOMER);
		return u;
	}

	private AppUser otherCustomer() {
		AppUser u = new AppUser();
		u.setUsername("customer2");
		u.setRole(Role.CUSTOMER);
		return u;
	}

	private AppUser admin() {
		AppUser u = new AppUser();
		u.setUsername("admin");
		u.setRole(Role.ADMIN);
		return u;
	}
}