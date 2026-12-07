package com.ecommerce.backend.service;

import com.ecommerce.backend.entity.Customer;
import com.ecommerce.backend.exception.ResourceNotFoundException;
import com.ecommerce.backend.repository.CustomerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;

    public CustomerService(CustomerRepository customerRepository) {
        this.customerRepository = customerRepository;
    }

    public List<Customer> getAllCustomers() {
        return customerRepository.findAll();
    }

    public Customer getCustomer(Integer id) {
        return customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + id));
    }

    @Transactional
    public Customer create(Customer customer) {
        customer.setCustomerId(null);
        return customerRepository.saveAndFlush(customer);
    }

    @Transactional
    public Customer update(Integer id, Customer customer) {
        getCustomer(id);
        customer.setCustomerId(id);
        return customerRepository.saveAndFlush(customer);
    }

    @Transactional
    public void delete(Integer id) {
        getCustomer(id);
        customerRepository.deleteById(id);
        customerRepository.flush();
    }
}
