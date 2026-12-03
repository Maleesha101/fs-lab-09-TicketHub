package com.example.ticketreservation.controller;

import com.example.ticketreservation.dto.StatsResponse;
import com.example.ticketreservation.dto.UserResponse;
import com.example.ticketreservation.dto.UserUpdateRequest;
import com.example.ticketreservation.service.AdminService;
import com.example.ticketreservation.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

	private final AdminService adminService;
	private final AuthService authService;

	public AdminController(AdminService adminService, AuthService authService) {
		this.adminService = adminService;
		this.authService = authService;
	}

	@GetMapping("/users")
	@PreAuthorize("hasRole('ADMIN')")
	public ResponseEntity<List<UserResponse>> listUsers() {
		return ResponseEntity.ok(adminService.listUsers());
	}

	@GetMapping("/stats")
	@PreAuthorize("hasRole('ADMIN')")
	public ResponseEntity<StatsResponse> stats() {
		return ResponseEntity.ok(adminService.stats());
	}

	@PutMapping("/users")
	@PreAuthorize("hasRole('ADMIN')")
	public ResponseEntity<UserResponse> updateUser(@RequestParam String id,
			@Valid @RequestBody UserUpdateRequest request,
			org.springframework.security.core.Authentication auth) {
		return ResponseEntity.ok(authService.updateUser(id, request, auth.getName()));
	}

	@DeleteMapping("/users")
	@PreAuthorize("hasRole('ADMIN')")
	public ResponseEntity<Void> deleteUser(@RequestParam String id,
			org.springframework.security.core.Authentication auth) {
		authService.deleteUser(id, auth.getName());
		return ResponseEntity.noContent().build();
	}
}
