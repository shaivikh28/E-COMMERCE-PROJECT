package com.ecommerce.backend.controller;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.time.YearMonth;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;

/** Payment flow over real HTTP calls (real Spring + SQL on H2): pay, decline, retry, COD, refund. */
@SpringBootTest
class PaymentApiIntegrationTest {

    @Autowired WebApplicationContext wac;
    MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(wac).build();
    }

    private MockHttpServletResponse send(HttpMethod method, String url, String json) throws Exception {
        var req = MockMvcRequestBuilders.request(method, url);
        if (json != null) req = req.contentType(MediaType.APPLICATION_JSON).content(json);
        return mvc.perform(req).andReturn().getResponse();
    }

    private static long idOf(String body, String field) {
        Matcher m = Pattern.compile("\"" + field + "\"\\s*:\\s*(\\d+)").matcher(body);
        assertTrue(m.find(), "no " + field + " in " + body);
        return Long.parseLong(m.group(1));
    }

    private static int count(String body, String needle) {
        int n = 0;
        for (int i = body.indexOf(needle); i >= 0; i = body.indexOf(needle, i + 1)) n++;
        return n;
    }

    private static String expiry() {
        YearMonth ym = YearMonth.now().plusYears(2);
        return String.format("%02d/%02d", ym.getMonthValue(), ym.getYear() % 100);
    }

    private String cardJson(String number) {
        return "{\"method\":\"CARD\",\"cardNumber\":\"" + number + "\",\"cardHolder\":\"Asha Rao\",\"expiry\":\"" + expiry() + "\",\"cvv\":\"123\"}";
    }

    private static final String UPI_OK = "{\"method\":\"UPI\",\"upiId\":\"success@upi\"}";

    private long productId;

    /** Creates category, product (stock 10, price 100.00), customer and an order for 2 units; returns the order id. */
    private long newOrder() throws Exception {
        String u = UUID.randomUUID().toString().substring(0, 8);
        long cat = idOf(send(HttpMethod.POST, "/api/categories", "{\"categoryName\":\"Pay-" + u + "\",\"active\":true}").getContentAsString(), "categoryId");
        productId = idOf(send(HttpMethod.POST, "/api/products", "{\"sku\":\"P-" + u + "\",\"productName\":\"Pay Product\",\"category\":{\"categoryId\":" + cat
                + "},\"unitPrice\":100.00,\"stockQuantity\":10,\"active\":true}").getContentAsString(), "productId");
        long cust = idOf(send(HttpMethod.POST, "/api/customers", "{\"customerCode\":\"PC-" + u + "\",\"fullName\":\"Pay Customer\"}").getContentAsString(), "customerId");
        MockHttpServletResponse o = send(HttpMethod.POST, "/api/orders", "{\"customerId\":" + cust + ",\"items\":[{\"productId\":" + productId + ",\"quantity\":2}]}");
        assertEquals(201, o.getStatus(), o.getContentAsString());
        return idOf(o.getContentAsString(), "orderId");
    }

    private String order(long id) throws Exception {
        return send(HttpMethod.GET, "/api/orders/" + id, null).getContentAsString();
    }

    @Test
    void newOrderIsUnpaid_thenUpiPaymentMarksItPaid() throws Exception {
        long id = newOrder();
        assertTrue(order(id).contains("\"paymentStatus\":\"UNPAID\""));
        MockHttpServletResponse r = send(HttpMethod.POST, "/api/orders/" + id + "/payments", UPI_OK);
        assertEquals(201, r.getStatus(), r.getContentAsString());
        String body = r.getContentAsString();
        assertTrue(body.contains("\"status\":\"PAID\""));
        assertTrue(body.contains("\"reference\":\"UPI-"));
        assertTrue(body.contains("\"amount\":236"), "2 x 100.00 + 18% tax = 236.00: " + body);
        String o = order(id);
        assertTrue(o.contains("\"paymentStatus\":\"PAID\"") && o.contains("\"paymentMethod\":\"UPI\""));
        assertEquals(1, count(send(HttpMethod.GET, "/api/orders/" + id + "/payments", null).getContentAsString(), "\"paymentId\""));
    }

    @Test
    void cardPaymentWorks_andTheCardNumberIsNeverReturnedOrStored() throws Exception {
        long id = newOrder();
        MockHttpServletResponse r = send(HttpMethod.POST, "/api/orders/" + id + "/payments", cardJson("4111 1111 1111 1111"));
        assertEquals(201, r.getStatus(), r.getContentAsString());
        assertTrue(r.getContentAsString().contains("Paid by card ending 1111"));
        String history = send(HttpMethod.GET, "/api/orders/" + id + "/payments", null).getContentAsString();
        assertFalse(history.contains("4111111111111111"));
        assertFalse(history.contains("cvv"));
    }

    @Test
    void declinedCard_isRecordedAsFailed_andRetryWithUpiSucceeds() throws Exception {
        long id = newOrder();
        MockHttpServletResponse declined = send(HttpMethod.POST, "/api/orders/" + id + "/payments", cardJson("4000000000000002"));
        assertEquals(201, declined.getStatus());
        assertTrue(declined.getContentAsString().contains("\"status\":\"FAILED\""));
        assertTrue(order(id).contains("\"paymentStatus\":\"FAILED\""));
        assertEquals(201, send(HttpMethod.POST, "/api/orders/" + id + "/payments", UPI_OK).getStatus());
        assertTrue(order(id).contains("\"paymentStatus\":\"PAID\""));
        assertEquals(2, count(send(HttpMethod.GET, "/api/orders/" + id + "/payments", null).getContentAsString(), "\"paymentId\""));
    }

    @Test
    void invalidPaymentInput_returns400_andSavesNothing() throws Exception {
        long id = newOrder();
        String url = "/api/orders/" + id + "/payments";
        assertEquals(400, send(HttpMethod.POST, url, cardJson("4111111111111112")).getStatus(), "bad Luhn");
        assertEquals(400, send(HttpMethod.POST, url, "{\"method\":\"CARD\",\"cardNumber\":\"4111111111111111\",\"cardHolder\":\"Asha Rao\",\"expiry\":\"01/20\",\"cvv\":\"123\"}").getStatus(), "expired");
        assertEquals(400, send(HttpMethod.POST, url, "{\"method\":\"UPI\",\"upiId\":\"nonsense\"}").getStatus(), "bad upi");
        assertEquals(400, send(HttpMethod.POST, url, "{\"method\":\"BITCOIN\"}").getStatus(), "bad method");
        assertEquals(400, send(HttpMethod.POST, url, "{}").getStatus(), "missing method");
        assertEquals(400, send(HttpMethod.POST, url, "{not json").getStatus(), "malformed");
        MockHttpServletResponse err = send(HttpMethod.POST, url, "{\"method\":\"UPI\",\"upiId\":\"nonsense\"}");
        assertTrue(err.getContentAsString().contains("\"error\""));
        assertEquals(0, count(send(HttpMethod.GET, url, null).getContentAsString(), "\"paymentId\""));
        assertTrue(order(id).contains("\"paymentStatus\":\"UNPAID\""));
        assertEquals(404, send(HttpMethod.POST, "/api/orders/99999999/payments", UPI_OK).getStatus());
        assertEquals(404, send(HttpMethod.GET, "/api/orders/99999999/payments", null).getStatus());
    }

    @Test
    void anOrderCannotBePaidTwice() throws Exception {
        long id = newOrder();
        assertEquals(201, send(HttpMethod.POST, "/api/orders/" + id + "/payments", UPI_OK).getStatus());
        MockHttpServletResponse again = send(HttpMethod.POST, "/api/orders/" + id + "/payments", UPI_OK);
        assertEquals(400, again.getStatus());
        assertTrue(again.getContentAsString().contains("already paid"));
    }

    @Test
    void cashOnDelivery_isPending_andBecomesPaidWhenDelivered() throws Exception {
        long id = newOrder();
        MockHttpServletResponse cod = send(HttpMethod.POST, "/api/orders/" + id + "/payments", "{\"method\":\"COD\"}");
        assertEquals(201, cod.getStatus(), cod.getContentAsString());
        assertTrue(cod.getContentAsString().contains("\"status\":\"PENDING\""));
        assertTrue(order(id).contains("\"paymentStatus\":\"PENDING\""));
        assertEquals(200, send(HttpMethod.PATCH, "/api/orders/" + id + "/status", "{\"status\":\"SHIPPED\"}").getStatus());
        assertTrue(order(id).contains("\"paymentStatus\":\"PENDING\""));
        assertEquals(200, send(HttpMethod.PATCH, "/api/orders/" + id + "/status", "{\"status\":\"DELIVERED\"}").getStatus());
        assertTrue(order(id).contains("\"paymentStatus\":\"PAID\""));
        assertTrue(send(HttpMethod.GET, "/api/orders/" + id + "/payments", null).getContentAsString().contains("Cash collected on delivery"));
    }

    @Test
    void cancellingAPaidOrder_refundsPayment_andRestoresStock() throws Exception {
        long id = newOrder();
        assertTrue(send(HttpMethod.GET, "/api/products/" + productId, null).getContentAsString().contains("\"stockQuantity\":8"));
        assertEquals(201, send(HttpMethod.POST, "/api/orders/" + id + "/payments", UPI_OK).getStatus());
        MockHttpServletResponse cancelled = send(HttpMethod.PATCH, "/api/orders/" + id + "/status", "{\"status\":\"CANCELLED\",\"note\":\"Customer request\"}");
        assertEquals(200, cancelled.getStatus(), cancelled.getContentAsString());
        assertTrue(cancelled.getContentAsString().contains("\"paymentStatus\":\"REFUNDED\""));
        String history = send(HttpMethod.GET, "/api/orders/" + id + "/payments", null).getContentAsString();
        assertTrue(history.contains("\"status\":\"PAID\"") && history.contains("\"status\":\"REFUNDED\""));
        assertTrue(send(HttpMethod.GET, "/api/products/" + productId, null).getContentAsString().contains("\"stockQuantity\":10"), "stock restored");
        assertEquals(400, send(HttpMethod.POST, "/api/orders/" + id + "/payments", UPI_OK).getStatus(), "cancelled order cannot be paid");
    }

    @Test
    void cancellingAnUnpaidOrder_isStillPossible_andItCannotBePaidAfterwards() throws Exception {
        long id = newOrder();
        assertEquals(200, send(HttpMethod.PATCH, "/api/orders/" + id + "/status", "{\"status\":\"CANCELLED\"}").getStatus());
        assertTrue(order(id).contains("\"paymentStatus\":\"UNPAID\""));
        assertEquals(400, send(HttpMethod.POST, "/api/orders/" + id + "/payments", UPI_OK).getStatus());
    }

    @Test
    void ordersListShowsPaymentStatus() throws Exception {
        long id = newOrder();
        assertEquals(201, send(HttpMethod.POST, "/api/orders/" + id + "/payments", UPI_OK).getStatus());
        String list = send(HttpMethod.GET, "/api/orders", null).getContentAsString();
        assertTrue(list.contains("\"orderId\":" + id) && list.contains("\"paymentStatus\":\"PAID\""));
    }
}
