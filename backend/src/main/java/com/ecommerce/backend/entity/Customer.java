
package com.ecommerce.backend.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;

@Entity
@Table(name = "Customer")
public class Customer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "customerId")
    private Integer customerId;

    @NotBlank(message = "Customer code is required")
    @Size(max = 50, message = "Customer code must be at most 50 characters")
    @Column(nullable = false, unique = true, length = 50)
    private String customerCode;

    @NotBlank(message = "Full name is required")
    @Size(min = 3, max = 150, message = "Full name must be 3 to 150 characters")
    @Column(nullable = false, length = 150)
    private String fullName;

    @Email(message = "Email must be valid")
    @Size(max = 150, message = "Email must be at most 150 characters")
    @Column(length = 150)
    private String email;

    @Pattern(regexp = "^[0-9+\\-\\s]{7,20}$", message = "Phone must be 7 to 20 digits (+, - and spaces allowed)")
    @Column(length = 20)
    private String phone;

    @Size(max = 255, message = "Billing address must be at most 255 characters")
    @Column(length = 255)
    private String billingAddress;

    @Size(max = 255, message = "Shipping address must be at most 255 characters")
    @Column(length = 255)
    private String shippingAddress;

    public Customer() {
    }

    public Integer getCustomerId() {
        return customerId;
    }

    public void setCustomerId(Integer customerId) {
        this.customerId = customerId;
    }

    public String getCustomerCode() {
        return customerCode;
    }

    public void setCustomerCode(String customerCode) {
        this.customerCode = customerCode;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getBillingAddress() {
        return billingAddress;
    }

    public void setBillingAddress(String billingAddress) {
        this.billingAddress = billingAddress;
    }

    public String getShippingAddress() {
        return shippingAddress;
    }

    public void setShippingAddress(String shippingAddress) {
        this.shippingAddress = shippingAddress;
    }
}
