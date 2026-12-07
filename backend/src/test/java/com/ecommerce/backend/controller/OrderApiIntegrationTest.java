package com.ecommerce.backend.controller;

import com.ecommerce.backend.entity.Category;
import com.ecommerce.backend.entity.Customer;
import com.ecommerce.backend.entity.Product;
import com.ecommerce.backend.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

/**
 * End-to-end API tests: real Spring context, real controllers/services/JPA, real SQL against an isolated
 * in-memory H2 database (see src/test/resources/application.properties). Nothing is mocked.
 */
@SpringBootTest
class OrderApiIntegrationTest {

    @Autowired WebApplicationContext wac;
    @Autowired CategoryRepository categories;
    @Autowired CustomerRepository customers;
    @Autowired ProductRepository products;
    @Autowired SalesOrderRepository orders;
    @Autowired OrderItemRepository orderItems;
    @Autowired OrderStatusHistoryRepository histories;

    MockMvc mvc;
    Customer customer;
    Product keyboard;   // 100.00, stock 10
    Product mouse;      // 49.99, stock 5

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(wac).build();
        Category c = new Category();
        c.setCategoryName("Cat-" + UUID.randomUUID());
        c.setActive(true);
        c = categories.save(c);
        customer = new Customer();
        customer.setCustomerCode("C-" + UUID.randomUUID());
        customer.setFullName("Asha Rao");
        customer = customers.save(customer);
        keyboard = newProduct(c, "Keyboard", "100.00", 10, true);
        mouse = newProduct(c, "Mouse", "49.99", 5, true);
    }

    private Product newProduct(Category c, String name, String price, int stock, boolean active) {
        Product p = new Product();
        p.setSku("SKU-" + UUID.randomUUID());
        p.setProductName(name);
        p.setCategory(c);
        p.setUnitPrice(new BigDecimal(price));
        p.setStockQuantity(stock);
        p.setActive(active);
        return products.save(p);
    }

    private int stock(Product p) { return products.findById(p.getProductId()).orElseThrow().getStockQuantity(); }

    private String orderJson(Object customerId, int[]... items) {
        StringBuilder sb = new StringBuilder("{\"customerId\":" + customerId + ",\"items\":[");
        for (int i = 0; i < items.length; i++) {
            if (i > 0) sb.append(',');
            sb.append("{\"productId\":").append(items[i][0]).append(",\"quantity\":").append(items[i][1]).append('}');
        }
        return sb.append("]}").toString();
    }

    private MockHttpServletResponse doPost(String json) throws Exception {
        return mvc.perform(post("/api/orders").contentType(MediaType.APPLICATION_JSON).content(json)).andReturn().getResponse();
    }

    private MockHttpServletResponse doPatch(long id, String json) throws Exception {
        return mvc.perform(patch("/api/orders/" + id + "/status").contentType(MediaType.APPLICATION_JSON).content(json)).andReturn().getResponse();
    }

    private MockHttpServletResponse doGet(String url) throws Exception {
        return mvc.perform(get(url)).andReturn().getResponse();
    }

    private static String field(String body, String name) {
        Matcher m = Pattern.compile("\"" + name + "\"\\s*:\\s*(\"([^\"]*)\"|-?[0-9.]+)").matcher(body);
        assertTrue(m.find(), "field " + name + " not in " + body);
        return m.group(2) != null ? m.group(2) : m.group(1);
    }

    private long createOrder(int[]... items) throws Exception {
        MockHttpServletResponse r = doPost(orderJson(customer.getCustomerId(), items));
        assertEquals(201, r.getStatus(), r.getContentAsString());
        return Long.parseLong(field(r.getContentAsString(), "orderId"));
    }


    // ---- create ------------------------------------------------------------------------------

    @Test
    void createOrder_returns201_calculatesTotals_deductsStock_savesRows() throws Exception {
        long ordersBefore = orders.count(), itemsBefore = orderItems.count(), historyBefore = histories.count();
        MockHttpServletResponse r = doPost(orderJson(customer.getCustomerId(),
                new int[]{keyboard.getProductId(), 2}, new int[]{mouse.getProductId(), 1}));
        String body = r.getContentAsString();
        assertEquals(201, r.getStatus(), body);
        assertEquals(0, new BigDecimal("249.99").compareTo(new BigDecimal(field(body, "subtotal"))));
        assertEquals(0, new BigDecimal("45.00").compareTo(new BigDecimal(field(body, "taxAmount"))));
        assertEquals(0, new BigDecimal("294.99").compareTo(new BigDecimal(field(body, "grandTotal"))));
        assertEquals("PLACED", field(body, "status"));
        assertEquals(8, stock(keyboard));
        assertEquals(4, stock(mouse));
        assertEquals(ordersBefore + 1, orders.count());
        assertEquals(itemsBefore + 2, orderItems.count());
        assertEquals(historyBefore + 1, histories.count());
    }

    @Test
    void duplicateProductIds_areMergedIntoSingleItem() throws Exception {
        long itemsBefore = orderItems.count();
        MockHttpServletResponse r = doPost(orderJson(customer.getCustomerId(),
                new int[]{keyboard.getProductId(), 2}, new int[]{keyboard.getProductId(), 3}));
        assertEquals(201, r.getStatus(), r.getContentAsString());
        assertEquals(itemsBefore + 1, orderItems.count());
        assertEquals(5, stock(keyboard));
    }

    @Test
    void invalidCustomerAndProduct_return404_andChangeNothing() throws Exception {
        long before = orders.count();
        assertEquals(404, doPost(orderJson(999999, new int[]{keyboard.getProductId(), 1})).getStatus());
        assertEquals(404, doPost(orderJson(customer.getCustomerId(), new int[]{999999, 1})).getStatus());
        assertEquals(before, orders.count());
        assertEquals(10, stock(keyboard));
    }

    @Test
    void invalidRequests_return400_andChangeNothing() throws Exception {
        long before = orders.count();
        int pid = keyboard.getProductId();
        assertEquals(400, doPost(orderJson(customer.getCustomerId(), new int[]{pid, 0})).getStatus(), "zero quantity");
        assertEquals(400, doPost(orderJson(customer.getCustomerId(), new int[]{pid, -1})).getStatus(), "negative quantity");
        assertEquals(400, doPost("{\"customerId\":" + customer.getCustomerId() + ",\"items\":[]}").getStatus(), "empty items");
        assertEquals(400, doPost("{\"customerId\":" + customer.getCustomerId() + "}").getStatus(), "missing items");
        assertEquals(400, doPost("{\"items\":[{\"productId\":" + pid + ",\"quantity\":1}]}").getStatus(), "missing customer");
        assertEquals(400, doPost("{\"customerId\":" + customer.getCustomerId() + ",\"items\":[null]}").getStatus(), "null item");
        assertEquals(400, doPost("{not json").getStatus(), "malformed JSON");
        MockHttpServletResponse r = doPost(orderJson(customer.getCustomerId(), new int[]{pid, 0}));
        assertTrue(r.getContentAsString().contains("\"error\""), "error body shape");
        assertEquals(before, orders.count());
        assertEquals(10, stock(keyboard));
    }

    @Test
    void insufficientStock_returns400_andStockUnchanged() throws Exception {
        MockHttpServletResponse r = doPost(orderJson(customer.getCustomerId(), new int[]{mouse.getProductId(), 6}));
        assertEquals(400, r.getStatus());
        assertTrue(r.getContentAsString().contains("Insufficient stock"));
        assertEquals(5, stock(mouse));
    }

    @Test
    void inactiveProduct_returns400() throws Exception {
        Product inactive = newProduct(keyboard.getCategory(), "Retired", "10.00", 10, false);
        MockHttpServletResponse r = doPost(orderJson(customer.getCustomerId(), new int[]{inactive.getProductId(), 1}));
        assertEquals(400, r.getStatus());
        assertTrue(r.getContentAsString().contains("inactive"));
        assertEquals(10, stock(inactive));
    }

    @Test
    void failureOnSecondProduct_rollsBackStockDeductionOfFirst_andSavesNoOrder() throws Exception {
        long before = orders.count(), itemsBefore = orderItems.count(), historyBefore = histories.count();
        // keyboard (lower id) is processed first and deducted, then mouse (only 5 in stock) fails.
        MockHttpServletResponse r = doPost(orderJson(customer.getCustomerId(),
                new int[]{keyboard.getProductId(), 2}, new int[]{mouse.getProductId(), 6}));
        assertEquals(400, r.getStatus());
        assertEquals(10, stock(keyboard), "first product's deduction must be rolled back");
        assertEquals(5, stock(mouse));
        assertEquals(before, orders.count());
        assertEquals(itemsBefore, orderItems.count());
        assertEquals(historyBefore, histories.count());
    }

    // ---- read --------------------------------------------------------------------------------

    @Test
    void getAllAndGetById_returnTheCreatedOrder() throws Exception {
        long id = createOrder(new int[]{keyboard.getProductId(), 1});
        MockHttpServletResponse all = doGet("/api/orders");
        assertEquals(200, all.getStatus());
        assertTrue(all.getContentAsString().contains("\"orderId\":" + id));
        MockHttpServletResponse one = doGet("/api/orders/" + id);
        assertEquals(200, one.getStatus());
        String body = one.getContentAsString();
        assertEquals("Asha Rao", field(body, "customerName"));
        assertTrue(body.contains("\"statusHistory\""));
        assertTrue(body.contains("\"productName\":\"Keyboard\""));
    }

    @Test
    void unknownOrderId_returns404_andNonNumericId_returns400() throws Exception {
        assertEquals(404, doGet("/api/orders/99999999").getStatus());
        MockHttpServletResponse bad = doGet("/api/orders/abc");
        assertEquals(400, bad.getStatus());
        assertTrue(bad.getContentAsString().contains("\"error\""));
    }

    @Test
    void taxRateEndpoint_returnsConfiguredRate() throws Exception {
        MockHttpServletResponse r = doGet("/api/orders/tax-rate");
        assertEquals(200, r.getStatus());
        assertEquals(0, new BigDecimal("0.18").compareTo(new BigDecimal(field(r.getContentAsString(), "taxRate"))));
    }

    // ---- status ------------------------------------------------------------------------------

    @Test
    void validStatusUpdate_changesStatus_andAppendsHistoryWithNote() throws Exception {
        long id = createOrder(new int[]{keyboard.getProductId(), 1});
        long historyBefore = histories.count();
        MockHttpServletResponse r = doPatch(id, "{\"status\":\"PROCESSING\",\"note\":\"Packed for dispatch\"}");
        assertEquals(200, r.getStatus(), r.getContentAsString());
        assertEquals("PROCESSING", field(r.getContentAsString(), "status"));
        assertTrue(r.getContentAsString().contains("Packed for dispatch"));
        assertEquals(historyBefore + 1, histories.count());
        assertEquals("PROCESSING", field(doGet("/api/orders/" + id).getContentAsString(), "status"));
    }

    @Test
    void invalidStatusNullStatusAndUnknownOrder_areRejected() throws Exception {
        long id = createOrder(new int[]{keyboard.getProductId(), 1});
        assertEquals(400, doPatch(id, "{\"status\":\"FLYING\"}").getStatus());
        assertEquals(400, doPatch(id, "{\"status\":null}").getStatus(), "null status must be 400, not 500");
        assertEquals(400, doPatch(id, "{}").getStatus());
        assertEquals(400, doPatch(id, "{\"status\":\"PROCESSING\",\"note\":\"" + "x".repeat(501) + "\"}").getStatus());
        assertEquals(404, doPatch(99999999L, "{\"status\":\"SHIPPED\"}").getStatus());
        assertEquals("PLACED", field(doGet("/api/orders/" + id).getContentAsString(), "status"));
    }

    @Test
    void cancellation_restoresStock_once_andCancelledOrderCannotChange() throws Exception {
        long id = createOrder(new int[]{keyboard.getProductId(), 3}, new int[]{mouse.getProductId(), 2});
        assertEquals(7, stock(keyboard));
        assertEquals(3, stock(mouse));
        assertEquals(200, doPatch(id, "{\"status\":\"CANCELLED\",\"note\":\"Customer request\"}").getStatus());
        assertEquals(10, stock(keyboard));
        assertEquals(5, stock(mouse));
        assertEquals(400, doPatch(id, "{\"status\":\"CANCELLED\"}").getStatus());
        assertEquals(400, doPatch(id, "{\"status\":\"SHIPPED\"}").getStatus());
        assertEquals(10, stock(keyboard), "stock must not be restored twice");
    }

    @Test
    void deliveredOrderCannotBeChanged() throws Exception {
        long id = createOrder(new int[]{keyboard.getProductId(), 1});
        assertEquals(200, doPatch(id, "{\"status\":\"DELIVERED\"}").getStatus());
        assertEquals(400, doPatch(id, "{\"status\":\"CANCELLED\"}").getStatus());
        assertEquals(9, stock(keyboard));
    }

    // ---- concurrency -------------------------------------------------------------------------

    @Test
    void twoSimultaneousOrdersForTheLastUnit_exactlyOneSucceeds() throws Exception {
        Product last = newProduct(keyboard.getCategory(), "Last unit", "10.00", 1, true);
        String json = orderJson(customer.getCustomerId(), new int[]{last.getProductId(), 1});
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch go = new CountDownLatch(1);
        Callable<Integer> attempt = () -> { go.await(); return doPost(json).getStatus(); };
        Future<Integer> a = pool.submit(attempt), b = pool.submit(attempt);
        go.countDown();
        List<Integer> codes = new ArrayList<>(List.of(a.get(30, TimeUnit.SECONDS), b.get(30, TimeUnit.SECONDS)));
        pool.shutdown();
        Collections.sort(codes);
        assertEquals(List.of(201, 400), codes, "one order wins, the other is rejected for insufficient stock");
        assertEquals(0, stock(last));
    }
}
