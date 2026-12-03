package com.example.ticketreservation.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;

public record ReservationUpdateRequest(
		@Min(1) @Max(10) Integer seats
) {
}