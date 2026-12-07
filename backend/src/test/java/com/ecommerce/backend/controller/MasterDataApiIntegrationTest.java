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

import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;

/** CRUD, validation, search and dashboard tests for Category, Product and Customer (real Spring + SQL on H2). */
@SpringBootTest
class MasterDataApiIntegrationTest {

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

    private static int idOf(String body, String field) {
        Matcher m = Pattern.compile("\"" + field + "\"\\s*:\\s*(\\d+)").matcher(body);
        assertTrue(m.find(), "no " + field + " in " + body);
        return Integer.parseInt(m.group(1));
    }

    private int newCategory() throws Exception {
        MockHttpServletResponse r = send(HttpMethod.POST, "/api/categories",
                "{\"categoryName\":\"Cat-" + UUID.randomUUID() + "\",\"description\":\"d\",\"active\":true}");
        assertEquals(201, r.getStatus(), r.getContentAsString());
        return idOf(r.getContentAsString(), "categoryId");
    }

    private String productJson(int categoryId, String sku, String name, String price, int stock) {
        return "{\"sku\":\"" + sku + "\",\"productName\":\"" + name + "\",\"category\":{\"categoryId\":" + categoryId
                + "},\"unitPrice\":" + price + ",\"stockQuantity\":" + stock + ",\"description\":\"test\",\"active\":true}";
    }

    @Test
    void categoryCrud_andValidation() throws Exception {
        int id = newCategory();
        assertEquals(200, send(HttpMethod.GET, "/api/categories/" + id, null).getStatus());
        MockHttpServletResponse upd = send(HttpMethod.PUT, "/api/categories/" + id,
                "{\"categoryName\":\"Renamed-" + UUID.randomUUID() + "\",\"description\":\"x\",\"active\":false}");
        assertEquals(200, upd.getStatus(), upd.getContentAsString());
        assertTrue(upd.getContentAsString().contains("\"active\":false"));
        assertEquals(400, send(HttpMethod.POST, "/api/categories", "{\"categoryName\":\"\",\"active\":true}").getStatus(), "blank name");
        assertEquals(404, send(HttpMethod.GET, "/api/categories/99999999", null).getStatus());
        assertEquals(404, send(HttpMethod.DELETE, "/api/categories/99999999", null).getStatus());
        assertEquals(200, send(HttpMethod.DELETE, "/api/categories/" + id, null).getStatus());
        assertEquals(404, send(HttpMethod.GET, "/api/categories/" + id, null).getStatus());
    }

    @Test
    void duplicateCategoryName_returns409() throws Exception {
        String name = "Dup-" + UUID.randomUUID();
        String body = "{\"categoryName\":\"" + name + "\",\"active\":true}";
        assertEquals(201, send(HttpMethod.POST, "/api/categories", body).getStatus());
        assertEquals(409, send(HttpMethod.POST, "/api/categories", body).getStatus());
    }

    @Test
    void productCrud_search_andValidation() throws Exception {
        int cat = newCategory();
        String sku = "SKU-" + UUID.randomUUID().toString().substring(0, 8);
        MockHttpServletResponse created = send(HttpMethod.POST, "/api/products", productJson(cat, sku, "Wireless Zebra Mouse", "499.50", 7));
        assertEquals(201, created.getStatus(), created.getContentAsString());
        int pid = idOf(created.getContentAsString(), "productId");

        // search by name part (case-insensitive) and by SKU
        String byName = send(HttpMethod.GET, "/api/products?search=zebra", null).getContentAsString();
        assertTrue(byName.contains("\"productId\":" + pid));
        String bySku = send(HttpMethod.GET, "/api/products?search=" + sku.toLowerCase(), null).getContentAsString();
        assertTrue(bySku.contains("\"productId\":" + pid));
        assertFalse(send(HttpMethod.GET, "/api/products?search=no-such-thing-xyz", null).getContentAsString().contains("\"productId\":" + pid));

        // update
        MockHttpServletResponse upd = send(HttpMethod.PUT, "/api/products/" + pid, productJson(cat, sku, "Wireless Zebra Mouse v2", "550.00", 3));
        assertEquals(200, upd.getStatus(), upd.getContentAsString());
        assertTrue(upd.getContentAsString().contains("v2"));

        // validation
        assertEquals(400, send(HttpMethod.POST, "/api/products", productJson(cat, "S-" + UUID.randomUUID(), "Bad Price", "0", 1)).getStatus(), "price 0");
        assertEquals(400, send(HttpMethod.POST, "/api/products", productJson(cat, "S-" + UUID.randomUUID(), "Bad Stock", "10", -1)).getStatus(), "negative stock");
        assertEquals(400, send(HttpMethod.POST, "/api/products", "{\"sku\":\"X\",\"productName\":\"No Category\",\"unitPrice\":10,\"stockQuantity\":1,\"active\":true}").getStatus(), "missing category");
        assertEquals(404, send(HttpMethod.POST, "/api/products", productJson(99999999, "S-" + UUID.randomUUID(), "Ghost Category", "10", 1)).getStatus(), "unknown category");
        assertEquals(409, send(HttpMethod.POST, "/api/products", productJson(cat, sku, "Duplicate Sku", "10", 1)).getStatus(), "duplicate sku");

        // a category that still has products cannot be deleted
        assertEquals(409, send(HttpMethod.DELETE, "/api/categories/" + cat, null).getStatus());
        assertEquals(200, send(HttpMethod.DELETE, "/api/products/" + pid, null).getStatus());
        assertEquals(404, send(HttpMethod.GET, "/api/products/" + pid, null).getStatus());
    }

    @Test
    void customerCrud_andValidation() throws Exception {
        String code = "CU-" + UUID.randomUUID().toString().substring(0, 8);
        String json = "{\"customerCode\":\"" + code + "\",\"fullName\":\"Meera Nair\",\"email\":\"meera@example.com\",\"phone\":\"9000000001\",\"billingAddress\":\"Bengaluru\",\"shippingAddress\":\"Mysuru\"}";
        MockHttpServletResponse c = send(HttpMethod.POST, "/api/customers", json);
        assertEquals(201, c.getStatus(), c.getContentAsString());
        int id = idOf(c.getContentAsString(), "customerId");
        assertEquals(200, send(HttpMethod.GET, "/api/customers/" + id, null).getStatus());
        assertEquals(200, send(HttpMethod.PUT, "/api/customers/" + id, json.replace("Meera Nair", "Meera N Rao")).getStatus());
        assertEquals(400, send(HttpMethod.POST, "/api/customers", json.replace(code, "CU-2" + code).replace("meera@example.com", "not-an-email")).getStatus(), "bad email");
        assertEquals(400, send(HttpMethod.POST, "/api/customers", json.replace(code, "CU-3" + code).replace("9000000001", "abc")).getStatus(), "bad phone");
        assertEquals(400, send(HttpMethod.POST, "/api/customers", "{\"customerCode\":\"\",\"fullName\":\"\"}").getStatus(), "blank fields");
        assertEquals(409, send(HttpMethod.POST, "/api/customers", json).getStatus(), "duplicate code");
        assertEquals(404, send(HttpMethod.GET, "/api/customers/99999999", null).getStatus());
        assertEquals(200, send(HttpMethod.DELETE, "/api/customers/" + id, null).getStatus());
    }

    @Test
    void dashboard_returnsSummary() throws Exception {
        MockHttpServletResponse r = send(HttpMethod.GET, "/api/dashboard", null);
        assertEquals(200, r.getStatus(), r.getContentAsString());
        String body = r.getContentAsString();
        for (String f : new String[]{"totalCustomers", "totalCategories", "totalProducts", "totalOrders", "totalRevenue", "ordersByStatus", "lowStockProducts", "recentOrders"}) {
            assertTrue(body.contains("\"" + f + "\""), "missing " + f);
        }
    }

    @Test
    void updatingToADuplicateSku_returns409_notA500() throws Exception {
        int cat = newCategory();
        String skuA = "A-" + UUID.randomUUID().toString().substring(0, 8), skuB = "B-" + UUID.randomUUID().toString().substring(0, 8);
        assertEquals(201, send(HttpMethod.POST, "/api/products", productJson(cat, skuA, "First Product", "10.00", 1)).getStatus());
        int b = idOf(send(HttpMethod.POST, "/api/products", productJson(cat, skuB, "Second Product", "10.00", 1)).getContentAsString(), "productId");
        assertEquals(409, send(HttpMethod.PUT, "/api/products/" + b, productJson(cat, skuA, "Second Product", "10.00", 1)).getStatus());
    }

    @Test
    void unknownUrlAndWrongMethod_keepTheirStatusAndReturnJsonError() throws Exception {
        MockHttpServletResponse r = send(HttpMethod.GET, "/api/does-not-exist", null);
        assertEquals(404, r.getStatus());
        assertTrue(r.getContentAsString().contains("\"error\""), r.getContentAsString());
        assertEquals(405, send(HttpMethod.POST, "/api/dashboard", "{}").getStatus());
    }

    /** The whole journey using only HTTP calls: master data -> order -> stock -> status -> cancel -> restore -> delete rules. */
    @Test
    void completeWorkflow_overHttpOnly() throws Exception {
        int cat = newCategory();
        String sku = "W-" + UUID.randomUUID().toString().substring(0, 8);
        int pid = idOf(send(HttpMethod.POST, "/api/products", productJson(cat, sku, "Workflow Product", "100.00", 10)).getContentAsString(), "productId");
        String code = "WC-" + UUID.randomUUID().toString().substring(0, 8);
        int cid = idOf(send(HttpMethod.POST, "/api/customers",
                "{\"customerCode\":\"" + code + "\",\"fullName\":\"Workflow Customer\"}").getContentAsString(), "customerId");

        // place an order for 3 units: subtotal 300.00, tax 54.00, total 354.00, stock 10 -> 7
        MockHttpServletResponse placed = send(HttpMethod.POST, "/api/orders",
                "{\"customerId\":" + cid + ",\"items\":[{\"productId\":" + pid + ",\"quantity\":3}]}");
        assertEquals(201, placed.getStatus(), placed.getContentAsString());
        String body = placed.getContentAsString();
        int oid = idOf(body, "orderId");
        assertTrue(body.contains("\"status\":\"PLACED\""));
        assertEquals(0, new java.math.BigDecimal("300.00").compareTo(new java.math.BigDecimal(java.util.regex.Pattern.compile("\"subtotal\":([0-9.]+)").matcher(body).results().findFirst().orElseThrow().group(1))));
        assertEquals(0, new java.math.BigDecimal("54.00").compareTo(new java.math.BigDecimal(java.util.regex.Pattern.compile("\"taxAmount\":([0-9.]+)").matcher(body).results().findFirst().orElseThrow().group(1))));
        assertEquals(0, new java.math.BigDecimal("354.00").compareTo(new java.math.BigDecimal(java.util.regex.Pattern.compile("\"grandTotal\":([0-9.]+)").matcher(body).results().findFirst().orElseThrow().group(1))));
        assertTrue(send(HttpMethod.GET, "/api/products/" + pid, null).getContentAsString().contains("\"stockQuantity\":7"));

        // the new order shows in the list (single query path) with its history, and on the dashboard
        String list = send(HttpMethod.GET, "/api/orders", null).getContentAsString();
        assertTrue(list.contains("\"orderId\":" + oid) && list.contains("PLACED"));
        assertEquals(200, send(HttpMethod.GET, "/api/dashboard", null).getStatus());

        // status flow and cancellation
        assertEquals(200, send(HttpMethod.PATCH, "/api/orders/" + oid + "/status", "{\"status\":\"PROCESSING\",\"note\":\"Packing\"}").getStatus());
        MockHttpServletResponse cancelled = send(HttpMethod.PATCH, "/api/orders/" + oid + "/status", "{\"status\":\"CANCELLED\",\"note\":\"Customer request\"}");
        assertEquals(200, cancelled.getStatus());
        String hist = cancelled.getContentAsString();
        assertTrue(hist.contains("PLACED") && hist.contains("PROCESSING") && hist.contains("CANCELLED") && hist.contains("Packing"));
        assertTrue(send(HttpMethod.GET, "/api/products/" + pid, null).getContentAsString().contains("\"stockQuantity\":10"), "stock must be restored");

        // product and customer used by an order cannot be deleted (clear 409), unused ones can
        assertEquals(409, send(HttpMethod.DELETE, "/api/products/" + pid, null).getStatus());
        assertEquals(409, send(HttpMethod.DELETE, "/api/customers/" + cid, null).getStatus());
        int freeProduct = idOf(send(HttpMethod.POST, "/api/products", productJson(cat, "F-" + UUID.randomUUID().toString().substring(0, 8), "Unused Product", "5.00", 1)).getContentAsString(), "productId");
        assertEquals(200, send(HttpMethod.DELETE, "/api/products/" + freeProduct, null).getStatus());
    }
}
