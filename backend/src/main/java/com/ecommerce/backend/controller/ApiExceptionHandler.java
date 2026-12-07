package com.ecommerce.backend.controller;

import com.ecommerce.backend.exception.ResourceNotFoundException;
import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.Map;
import java.util.stream.Collectors;

/** All error bodies use the shape {"error": "<message>"} which the Angular UI reads. */
@RestControllerAdvice
public class ApiExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    private static ResponseEntity<Map<String, String>> body(HttpStatus status, String message) {
        return ResponseEntity.status(status).body(Map.of("error", message));
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<Map<String, String>> notFound(ResourceNotFoundException e) {
        return body(HttpStatus.NOT_FOUND, e.getMessage());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> badRequest(IllegalArgumentException e) {
        return body(HttpStatus.BAD_REQUEST, e.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> invalid(MethodArgumentNotValidException e) {
        String details = e.getBindingResult().getFieldErrors().stream()
                .map(f -> f.getField() + " " + f.getDefaultMessage())
                .distinct().sorted().collect(Collectors.joining("; "));
        return body(HttpStatus.BAD_REQUEST,
                "Invalid order request. Customer and at least one item with a positive quantity are required."
                        + (details.isEmpty() ? "" : " (" + details + ")"));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> unreadable(HttpMessageNotReadableException e) {
        return body(HttpStatus.BAD_REQUEST, "Request body is missing or malformed.");
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, String>> badParameter(MethodArgumentTypeMismatchException e) {
        return body(HttpStatus.BAD_REQUEST, "Invalid value for '" + e.getName() + "'.");
    }

    /** Deadlock / lock timeout: the transaction was rolled back, the client may simply retry. */
    @ExceptionHandler(PessimisticLockingFailureException.class)
    public ResponseEntity<Map<String, String>> lockFailure(PessimisticLockingFailureException e) {
        return body(HttpStatus.CONFLICT, "The order could not be processed because the data was busy. Please retry.");
    }

    /** e.g. deleting a product/customer that is referenced by an order (foreign key). */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> integrity(DataIntegrityViolationException e) {
        return body(HttpStatus.CONFLICT, "This conflicts with existing data: a record with the same SKU, customer code or category name already exists, or the record is used by other records (for example an order or a product).");
    }

    /** Bean Validation failure raised while saving (for example data that bypassed the controller). */
    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<Map<String, String>> constraint(ConstraintViolationException e) {
        String details = e.getConstraintViolations().stream()
                .map(v -> v.getPropertyPath() + " " + v.getMessage()).sorted().collect(Collectors.joining("; "));
        return body(HttpStatus.BAD_REQUEST, "Invalid data: " + details);
    }

    /**
     * Last resort. Framework errors (unknown URL, wrong method, unsupported media type) keep their own
     * HTTP status; anything else is logged with its stack trace and returned as JSON, so the Angular page
     * always receives {"error": "..."} and can show a message instead of staying on "Loading".
     */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> unexpected(Exception e) {
        if (e instanceof ErrorResponse er) {
            ProblemDetail pd = er.getBody();
            String msg = pd.getDetail() != null ? pd.getDetail() : (pd.getTitle() != null ? pd.getTitle() : "Request failed.");
            return ResponseEntity.status(er.getStatusCode()).body(Map.of("error", msg));
        }
        log.error("Unexpected error while handling a request", e);
        return body(HttpStatus.INTERNAL_SERVER_ERROR, "Unexpected server error. Check the backend console for details.");
    }
}
