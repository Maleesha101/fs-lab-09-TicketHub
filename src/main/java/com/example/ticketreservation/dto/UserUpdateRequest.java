package com.example.ticketreservation.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UserUpdateRequest(
		@NotBlank @Size(max = 100) String fullName,
		@Size(max = 50) String role,
		@NotBlank @Size(min = 6) String password,
		@Email @Size(max = 100) String email
) {
}