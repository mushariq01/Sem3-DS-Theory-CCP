import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Scanner;

/**
 * Single-file CLI Entry Point for FreshCart Supermart POS & Inventory Management System.
 * Integrates 6 custom data structures: Hash Table, Queue, BST, Min-Heap, Stack, and Array.
 */
public class FreshCartApp {
    private final SupermartSystem system;
    private final Scanner scanner;

    public FreshCartApp() {
        this.system = new SupermartSystem();
        this.scanner = new Scanner(System.in);
    }

    public static void main(String[] args) {
        new FreshCartApp().run();
    }

    public void run() {
        printBanner();
        boolean running = true;

        while (running) {
            printMainMenu();
            int choice = readInt("Select an option: ");
            System.out.println();

            switch (choice) {
                case 1 -> handleCashierMenu();
                case 2 -> handleInventoryMenu();
                case 3 -> handleAnalyticsMenu();
                case 0 -> {
                    System.out.println("Thank you for using " + SupermartSystem.STORE_NAME + " POS. Goodbye!");
                    running = false;
                }
                default -> System.out.println("Invalid option. Please choose 0-3.");
            }
        }
    }

    private void printBanner() {
        System.out.println("============================================================");
        System.out.println("          WELCOME TO " + SupermartSystem.STORE_NAME.toUpperCase() + " POS & INVENTORY");
        System.out.println("============================================================");
        System.out.println("Loaded " + system.getProductCount() + " products | "
                + SupermartSystem.REGISTER_COUNT + " Checkout Registers | Express <= "
                + SupermartSystem.EXPRESS_MAX_ITEMS + " items");
    }

    private void printMainMenu() {
        System.out.println("\n--- MAIN MENU ---");
        System.out.println("1. Cashier & Checkout Lanes   (Hash Table, Queue, Stack)");
        System.out.println("2. Stockroom & Inventory      (Hash Table, BST, Min-Heap)");
        System.out.println("3. Store Analytics            (Register Array)");
        System.out.println("0. Exit");
    }

    // ==================== 1. CASHIER & CHECKOUT ====================

    private void handleCashierMenu() {
        boolean inMenu = true;
        while (inMenu) {
            System.out.println("\n--- CASHIER & CHECKOUT MODE ---");
            System.out.println("1. Add Customer to Checkout Lane (Enqueue)");
            System.out.println("2. View Checkout Queues (Regular & Express)");
            System.out.println("3. Serve Next Customer & Scan Items (Dequeue + Stack)");
            System.out.println("0. Back to Main Menu");

            int choice = readInt("Select an option: ");
            switch (choice) {
                case 1 -> enqueueCustomerFlow();
                case 2 -> printQueues();
                case 3 -> serveCustomerFlow();
                case 0 -> inMenu = false;
                default -> System.out.println("Invalid option.");
            }
        }
    }

    private void enqueueCustomerFlow() {
        String name = readNonEmptyString("Customer name: ");
        int items = readPositiveInt("Estimated number of items: ");

        System.out.println("Select Lane: [1] Regular Lane   [2] Express Lane (<= "
                + SupermartSystem.EXPRESS_MAX_ITEMS + " items)");
        int laneChoice = readInt("Lane: ");

        if (laneChoice == 2) {
            Customer expressCustomer = system.enqueueExpress(name, items);
            if (expressCustomer == null) {
                System.out.println("Express Lane rejected " + name + ": " + items
                        + " items exceeds the limit of " + SupermartSystem.EXPRESS_MAX_ITEMS + ".");
                String fallback = readNonEmptyString("Place in Regular Lane instead? (y/n): ");
                if (fallback.equalsIgnoreCase("y")) {
                    Customer c = system.enqueueRegular(name, items);
                    System.out.println("Added to Regular Lane: " + c);
                }
            } else {
                System.out.println("Added to Express Lane: " + expressCustomer);
            }
        } else if (laneChoice == 1) {
            Customer c = system.enqueueRegular(name, items);
            System.out.println("Added to Regular Lane: " + c);
        } else {
            System.out.println("Invalid lane choice.");
        }
    }

    private void printQueues() {
        printQueue("Regular Lane", system.getRegularLane());
        printQueue("Express Lane (<= " + SupermartSystem.EXPRESS_MAX_ITEMS + " items)", system.getExpressLane());
    }

    private void printQueue(String label, CheckoutQueue queue) {
        System.out.println("\n[" + label + "] Waiting: " + queue.size());
        if (queue.isEmpty()) {
            System.out.println("  (empty)");
            return;
        }
        int pos = 1;
        for (Customer c : queue.snapshot()) {
            System.out.println("  " + pos++ + ". " + c);
        }
    }

    private void serveCustomerFlow() {
        System.out.println("Serve from: [1] Regular Lane (" + system.getRegularLane().size()
                + " waiting)   [2] Express Lane (" + system.getExpressLane().size() + " waiting)");
        int laneChoice = readInt("Select lane: ");

        CheckoutQueue selectedLane = switch (laneChoice) {
            case 1 -> system.getRegularLane();
            case 2 -> system.getExpressLane();
            default -> null;
        };

        if (selectedLane == null) {
            System.out.println("Invalid lane.");
            return;
        }
        if (selectedLane.isEmpty()) {
            System.out.println("No customers waiting in " + selectedLane.getLaneName() + ".");
            return;
        }

        int registerNumber = readInt("Assign Register (1 to " + SupermartSystem.REGISTER_COUNT + "): ");
        if (registerNumber < 1 || registerNumber > SupermartSystem.REGISTER_COUNT) {
            System.out.println("Invalid register number.");
            return;
        }
        int registerIndex = registerNumber - 1;

        Customer customer = selectedLane.dequeue();
        System.out.println("\nServing " + customer + " at Register #" + registerNumber
                + " (" + selectedLane.getLaneName() + ")");

        ReceiptStack receiptStack = new ReceiptStack();
        boolean checkingOut = true;

        while (checkingOut) {
            printActiveReceiptPreview(receiptStack);
            System.out.println("Checkout Actions: [1] Scan Barcode (Push)  [2] Void Last Item (Pop)  "
                    + "[3] Finish & Print Receipt  [4] Cancel Transaction");
            int action = readInt("Action: ");

            switch (action) {
                case 1 -> scanItemIntoStack(receiptStack);
                case 2 -> voidLastItemFromStack(receiptStack);
                case 3 -> {
                    if (receiptStack.isEmpty()) {
                        System.out.println("Cannot finish with 0 scanned items. Scan an item or cancel.");
                    } else {
                        double total = system.finalizeCheckout(receiptStack, registerIndex);
                        printFinalReceipt(customer, registerNumber, receiptStack, total);
                        printImmediateLowStockWarning();
                        checkingOut = false;
                    }
                }
                case 4 -> {
                    receiptStack.clear();
                    System.out.println("Transaction cancelled. Receipt stack cleared; inventory unchanged.");
                    checkingOut = false;
                }
                default -> System.out.println("Invalid action.");
            }
        }
    }

    private void scanItemIntoStack(ReceiptStack receiptStack) {
        String barcode = readNonEmptyString("Enter product barcode (e.g., BAR-1001): ");
        Product product = system.lookupByBarcode(barcode);
        if (product == null) {
            System.out.println("Barcode not found in Hash Table: " + barcode);
            return;
        }

        int alreadyInCart = receiptStack.getScannedQuantityForBarcode(product.getBarcode());
        int available = product.getStock() - alreadyInCart;
        if (available <= 0) {
            System.out.println("Out of stock for " + product.getName() + " (Stock: " + product.getStock() + ").");
            return;
        }

        System.out.println("Found: " + product.getName() + " ($" + String.format("%.2f", product.getPrice())
                + ") | Available: " + available);
        int qty = readPositiveInt("Quantity: ");
        if (qty > available) {
            System.out.println("Only " + available + " unit(s) available. Scan cancelled.");
            return;
        }

        ReceiptItem item = new ReceiptItem(product, qty);
        receiptStack.push(item);
        System.out.println("Pushed onto Receipt Stack: " + item);
    }

    private void voidLastItemFromStack(ReceiptStack receiptStack) {
        ReceiptItem voided = receiptStack.pop();
        if (voided == null) {
            System.out.println("Receipt Stack is empty. Nothing to void.");
        } else {
            System.out.println("Voided (popped in O(1)): " + voided);
        }
    }

    private void printActiveReceiptPreview(ReceiptStack receiptStack) {
        System.out.println("\n--- Active Receipt (Items: " + receiptStack.size() + ") ---");
        if (receiptStack.isEmpty()) {
            System.out.println("  (no items scanned yet)");
            return;
        }
        double subtotal = 0.0;
        for (ReceiptItem item : receiptStack.getItemsInScanOrder()) {
            System.out.println("  " + item);
            subtotal += item.getLineTotal();
        }
        System.out.printf("  Running Subtotal: $%.2f%n", subtotal);
    }

    private void printFinalReceipt(Customer customer, int registerNumber, ReceiptStack receiptStack, double total) {
        System.out.println("\n==================================================");
        System.out.println("              " + SupermartSystem.STORE_NAME.toUpperCase());
        System.out.println("==================================================");
        System.out.println("Customer : " + customer.getName() + " (#" + customer.getCustomerId() + ")");
        System.out.println("Register : Register #" + registerNumber);
        System.out.println("--------------------------------------------------");
        for (ReceiptItem item : receiptStack.getItemsInScanOrder()) {
            System.out.println(item);
        }
        System.out.println("--------------------------------------------------");
        System.out.printf("TOTAL PAID:                               $%7.2f%n", total);
        System.out.println("==================================================");
    }

    private void printImmediateLowStockWarning() {
        Product lowest = system.getMostUrgentLowStockProduct();
        if (lowest != null && lowest.getStock() <= SupermartSystem.DEFAULT_LOW_STOCK_THRESHOLD) {
            System.out.println("[LOW-STOCK ALERT from Min-Heap root] " + lowest.getName()
                    + " (" + lowest.getBarcode() + ") now has only " + lowest.getStock() + " left!");
        }
    }

    // ==================== 2. INVENTORY MANAGEMENT ====================

    private void handleInventoryMenu() {
        boolean inMenu = true;
        while (inMenu) {
            System.out.println("\n--- STOCKROOM & INVENTORY MODE ---");
            System.out.println("1. Lookup Product by Barcode       (Hash Table O(1))");
            System.out.println("2. View All Products Sorted Price  (BST In-Order)");
            System.out.println("3. Search Products by Price Range  (BST Range Query)");
            System.out.println("4. View Low-Stock Alerts           (Min-Heap)");
            System.out.println("5. Add New Product                 (Hash Table + BST + Heap)");
            System.out.println("6. Restock Existing Product        (Hash Table + Heapify)");
            System.out.println("0. Back to Main Menu");

            int choice = readInt("Select an option: ");
            switch (choice) {
                case 1 -> lookupProductFlow();
                case 2 -> printProductTable("Catalog Sorted by Price (BST In-Order)",
                        system.getAllProductsSortedByPrice());
                case 3 -> priceRangeSearchFlow();
                case 4 -> lowStockAlertFlow();
                case 5 -> addProductFlow();
                case 6 -> restockProductFlow();
                case 0 -> inMenu = false;
                default -> System.out.println("Invalid option.");
            }
        }
    }

    private void lookupProductFlow() {
        String barcode = readNonEmptyString("Enter barcode (e.g., BAR-1005): ");
        Product product = system.lookupByBarcode(barcode);
        if (product == null) {
            System.out.println("No product found for barcode: " + barcode);
        } else {
            System.out.println("Found: " + product);
        }
    }

    private void priceRangeSearchFlow() {
        double min = readNonNegativeDouble("Minimum price ($): ");
        double max = readNonNegativeDouble("Maximum price ($): ");
        if (min > max) {
            System.out.println("Minimum price cannot exceed maximum price.");
            return;
        }
        List<Product> matches = system.findProductsInPriceRange(min, max);
        printProductTable(String.format("Products Priced Between $%.2f and $%.2f", min, max), matches);
    }

    private void lowStockAlertFlow() {
        Product minProduct = system.getMostUrgentLowStockProduct();
        if (minProduct == null) {
            System.out.println("Inventory is empty.");
            return;
        }
        System.out.println("\n[O(1) Min-Heap Root - Most Urgent Item]");
        System.out.println("  " + minProduct);

        int threshold = readNonNegativeInt("Show all items with stock <= threshold (e.g., 10): ");
        List<Product> alerts = system.getLowStockAlerts(threshold);
        printProductTable("Low-Stock Alerts (Stock <= " + threshold + ")", alerts);
    }

    private void addProductFlow() {
        String barcode = readNonEmptyString("New Barcode (e.g., BAR-1011): ").toUpperCase();
        if (system.lookupByBarcode(barcode) != null) {
            System.out.println("A product with barcode " + barcode + " already exists.");
            return;
        }
        String name = readNonEmptyString("Product Name: ");
        String category = readNonEmptyString("Category: ");
        double price = readPositiveDouble("Price ($): ");
        int stock = readNonNegativeInt("Initial Stock Quantity: ");

        Product product = new Product(barcode, name, category, price, stock);
        if (system.addProduct(product)) {
            System.out.println("Added product to Hash Table, BST, and Min-Heap:\n  " + product);
        } else {
            System.out.println("Failed to add product.");
        }
    }

    private void restockProductFlow() {
        String barcode = readNonEmptyString("Enter barcode to restock: ");
        Product existing = system.lookupByBarcode(barcode);
        if (existing == null) {
            System.out.println("Product not found: " + barcode);
            return;
        }
        System.out.println("Current: " + existing);
        int qty = readPositiveInt("Units to add: ");
        if (system.restockProduct(barcode, qty)) {
            System.out.println("Restocked & heapified! Updated: " + existing);
        }
    }

    private void printProductTable(String title, List<Product> products) {
        System.out.println("\n--- " + title + " (" + products.size() + " items) ---");
        if (products.isEmpty()) {
            System.out.println("  (no matching products)");
            return;
        }
        System.out.println("Barcode    | Name                   | Category     |   Price | Stock");
        System.out.println("-----------------------------------------------------------------------");
        for (Product p : products) {
            System.out.println(p);
        }
    }

    // ==================== 3. STORE ANALYTICS ====================

    private void handleAnalyticsMenu() {
        RegisterStatsArray stats = system.getRegisterStats();
        System.out.println("--- DAILY REGISTER SALES STATISTICS (ARRAY TRAVERSAL) ---");
        System.out.println("Register     | Transactions | Daily Revenue");
        System.out.println("--------------------------------------------");
        for (int i = 0; i < stats.getRegisterCount(); i++) {
            System.out.printf("Register #%-2d | %12d | $%11.2f%n",
                    (i + 1), stats.getRegisterTransactions(i), stats.getRegisterRevenue(i));
        }
        System.out.println("--------------------------------------------");
        System.out.printf("TOTAL STORE  | %12d | $%11.2f%n",
                stats.getTotalTransactions(), stats.getTotalRevenue());

        if (stats.getTotalTransactions() > 0) {
            int topIdx = stats.getTopPerformingRegisterIndex();
            System.out.printf("Top Register : Register #%d ($%.2f)%n",
                    (topIdx + 1), stats.getRegisterRevenue(topIdx));
        }
    }

    // ==================== INPUT HELPERS ====================

    private String readNonEmptyString(String prompt) {
        while (true) {
            System.out.print(prompt);
            String line = scanner.nextLine().trim();
            if (!line.isEmpty()) {
                return line;
            }
            System.out.println("Input cannot be empty.");
        }
    }

    private int readInt(String prompt) {
        while (true) {
            System.out.print(prompt);
            String line = scanner.nextLine().trim();
            try {
                return Integer.parseInt(line);
            } catch (NumberFormatException e) {
                System.out.println("Please enter a valid whole number.");
            }
        }
    }

    private int readPositiveInt(String prompt) {
        while (true) {
            int val = readInt(prompt);
            if (val > 0) {
                return val;
            }
            System.out.println("Please enter a number greater than 0.");
        }
    }

    private int readNonNegativeInt(String prompt) {
        while (true) {
            int val = readInt(prompt);
            if (val >= 0) {
                return val;
            }
            System.out.println("Please enter 0 or a positive number.");
        }
    }

    private double readPositiveDouble(String prompt) {
        while (true) {
            System.out.print(prompt);
            String line = scanner.nextLine().trim();
            try {
                double val = Double.parseDouble(line);
                if (val > 0) {
                    return val;
                }
            } catch (NumberFormatException ignored) {
            }
            System.out.println("Please enter a valid amount greater than 0.");
        }
    }

    private double readNonNegativeDouble(String prompt) {
        while (true) {
            System.out.print(prompt);
            String line = scanner.nextLine().trim();
            try {
                double val = Double.parseDouble(line);
                if (val >= 0) {
                    return val;
                }
            } catch (NumberFormatException ignored) {
            }
            System.out.println("Please enter 0 or a positive amount.");
        }
    }
}

// ==================== MODELS ====================

/**
 * Represents a waiting customer in a supermarket checkout lane.
 */
class Customer {
    private final int customerId;
    private final String name;
    private final int itemCount;

    public Customer(int customerId, String name, int itemCount) {
        this.customerId = customerId;
        this.name = name;
        this.itemCount = itemCount;
    }

    public int getCustomerId() {
        return customerId;
    }

    public String getName() {
        return name;
    }

    public int getItemCount() {
        return itemCount;
    }

    @Override
    public String toString() {
        return String.format("#%d %s (%d items)", customerId, name, itemCount);
    }
}

/**
 * Represents a supermarket product stored across the POS and inventory structures.
 */
class Product {
    private final String barcode;
    private String name;
    private String category;
    private double price;
    private int stock;
    private int heapIndex = -1;

    public Product(String barcode, String name, String category, double price, int stock) {
        this.barcode = barcode;
        this.name = name;
        this.category = category;
        this.price = price;
        this.stock = stock;
    }

    public String getBarcode() {
        return barcode;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public double getPrice() {
        return price;
    }

    public void setPrice(double price) {
        this.price = price;
    }

    public int getStock() {
        return stock;
    }

    public void setStock(int stock) {
        this.stock = stock;
    }

    public int getHeapIndex() {
        return heapIndex;
    }

    public void setHeapIndex(int heapIndex) {
        this.heapIndex = heapIndex;
    }

    @Override
    public String toString() {
        return String.format("%-10s | %-22s | %-12s | $%6.2f | Stock: %3d",
                barcode, name, category, price, stock);
    }
}

/**
 * Represents a scanned line item on an active checkout receipt.
 */
class ReceiptItem {
    private final Product product;
    private final int quantity;

    public ReceiptItem(Product product, int quantity) {
        this.product = product;
        this.quantity = quantity;
    }

    public Product getProduct() {
        return product;
    }

    public int getQuantity() {
        return quantity;
    }

    public double getLineTotal() {
        return product.getPrice() * quantity;
    }

    @Override
    public String toString() {
        return String.format("%-22s x%-2d @ $%6.2f = $%7.2f",
                product.getName(), quantity, product.getPrice(), getLineTotal());
    }
}

// ==================== DATA STRUCTURES ====================

/**
 * Custom FIFO Queue managing customer checkout lines (Regular & Express lanes).
 */
class CheckoutQueue {
    private static class Node {
        final Customer customer;
        Node next;

        Node(Customer customer) {
            this.customer = customer;
        }
    }

    private final String laneName;
    private final int maxItemsAllowed; // 0 or negative means unlimited (Regular lane)
    private Node front;
    private Node rear;
    private int size;

    public CheckoutQueue(String laneName, int maxItemsAllowed) {
        this.laneName = laneName;
        this.maxItemsAllowed = maxItemsAllowed;
        this.front = null;
        this.rear = null;
        this.size = 0;
    }

    /**
     * Enqueues a customer at the rear of the queue in O(1) time.
     * Returns false if the customer exceeds the lane's item limit (e.g., Express <= 10 items).
     */
    public boolean enqueue(Customer customer) {
        if (customer == null) {
            return false;
        }
        if (maxItemsAllowed > 0 && customer.getItemCount() > maxItemsAllowed) {
            return false;
        }
        Node node = new Node(customer);
        if (rear == null) {
            front = node;
            rear = node;
        } else {
            rear.next = node;
            rear = node;
        }
        size++;
        return true;
    }

    /**
     * Dequeues and returns the customer at the front of the queue in O(1) time.
     */
    public Customer dequeue() {
        if (front == null) {
            return null;
        }
        Customer served = front.customer;
        front = front.next;
        if (front == null) {
            rear = null;
        }
        size--;
        return served;
    }

    public Customer peek() {
        return front == null ? null : front.customer;
    }

    public boolean isEmpty() {
        return size == 0;
    }

    public int size() {
        return size;
    }

    public String getLaneName() {
        return laneName;
    }

    public int getMaxItemsAllowed() {
        return maxItemsAllowed;
    }

    public List<Customer> snapshot() {
        List<Customer> list = new ArrayList<>();
        Node current = front;
        while (current != null) {
            list.add(current.customer);
            current = current.next;
        }
        return list;
    }
}

/**
 * Custom Binary Search Tree organizing products in ascending order by price
 * (using barcode as a deterministic tie-breaker when prices match).
 */
class InventoryBST {
    private static class Node {
        Product product;
        Node left;
        Node right;

        Node(Product product) {
            this.product = product;
        }
    }

    private Node root;

    public void insert(Product product) {
        if (product == null) {
            return;
        }
        root = insertRec(root, product);
    }

    private Node insertRec(Node node, Product product) {
        if (node == null) {
            return new Node(product);
        }
        int cmp = compareProducts(product, node.product);
        if (cmp < 0) {
            node.left = insertRec(node.left, product);
        } else if (cmp > 0) {
            node.right = insertRec(node.right, product);
        } else {
            node.product = product;
        }
        return node;
    }

    private int compareProducts(Product a, Product b) {
        int priceCmp = Double.compare(a.getPrice(), b.getPrice());
        if (priceCmp != 0) {
            return priceCmp;
        }
        return a.getBarcode().compareToIgnoreCase(b.getBarcode());
    }

    /**
     * Returns all products sorted by ascending price via in-order traversal.
     */
    public List<Product> inorderTraversal() {
        List<Product> result = new ArrayList<>();
        inorderRec(root, result);
        return result;
    }

    private void inorderRec(Node node, List<Product> result) {
        if (node == null) {
            return;
        }
        inorderRec(node.left, result);
        result.add(node.product);
        inorderRec(node.right, result);
    }

    /**
     * Returns all products priced within [minPrice, maxPrice] using pruned in-order traversal.
     */
    public List<Product> findInPriceRange(double minPrice, double maxPrice) {
        List<Product> result = new ArrayList<>();
        rangeRec(root, minPrice, maxPrice, result);
        return result;
    }

    private void rangeRec(Node node, double minPrice, double maxPrice, List<Product> result) {
        if (node == null) {
            return;
        }
        double price = node.product.getPrice();
        if (price >= minPrice) {
            rangeRec(node.left, minPrice, maxPrice, result);
        }
        if (price >= minPrice && price <= maxPrice) {
            result.add(node.product);
        }
        if (price <= maxPrice) {
            rangeRec(node.right, minPrice, maxPrice, result);
        }
    }
}

/**
 * Custom array-backed Min-Heap keyed on product stock quantity.
 * Keeps the lowest-stock item at the root for O(1) low-stock inspection.
 */
class LowStockMinHeap {
    private Product[] heap;
    private int size;

    public LowStockMinHeap(int initialCapacity) {
        this.heap = new Product[Math.max(16, initialCapacity)];
        this.size = 0;
    }

    public void insert(Product product) {
        if (product == null) {
            return;
        }
        if (size == heap.length) {
            resize();
        }
        heap[size] = product;
        product.setHeapIndex(size);
        heapifyUp(size);
        size++;
    }

    /**
     * Returns the product with the lowest stock quantity in O(1) time.
     */
    public Product getMin() {
        return size == 0 ? null : heap[0];
    }

    /**
     * Re-establishes the Min-Heap property after a product's stock changes (sale or restock).
     */
    public void onStockUpdated(Product product) {
        if (product == null) {
            return;
        }
        int idx = product.getHeapIndex();
        if (idx < 0 || idx >= size || heap[idx] != product) {
            return;
        }
        heapifyUp(idx);
        heapifyDown(product.getHeapIndex());
    }

    /**
     * Collects all products whose stock is at or below the given threshold, sorted by lowest stock first.
     */
    public List<Product> getLowStockAlerts(int threshold) {
        List<Product> alerts = new ArrayList<>();
        for (int i = 0; i < size; i++) {
            if (heap[i].getStock() <= threshold) {
                alerts.add(heap[i]);
            }
        }
        alerts.sort((a, b) -> Integer.compare(a.getStock(), b.getStock()));
        return alerts;
    }

    public int size() {
        return size;
    }

    private void heapifyUp(int idx) {
        while (idx > 0) {
            int parent = (idx - 1) / 2;
            if (heap[idx].getStock() < heap[parent].getStock()) {
                swap(idx, parent);
                idx = parent;
            } else {
                break;
            }
        }
    }

    private void heapifyDown(int idx) {
        while (true) {
            int left = 2 * idx + 1;
            int right = 2 * idx + 2;
            int smallest = idx;

            if (left < size && heap[left].getStock() < heap[smallest].getStock()) {
                smallest = left;
            }
            if (right < size && heap[right].getStock() < heap[smallest].getStock()) {
                smallest = right;
            }
            if (smallest != idx) {
                swap(idx, smallest);
                idx = smallest;
            } else {
                break;
            }
        }
    }

    private void swap(int i, int j) {
        Product temp = heap[i];
        heap[i] = heap[j];
        heap[j] = temp;
        heap[i].setHeapIndex(i);
        heap[j].setHeapIndex(j);
    }

    private void resize() {
        Product[] expanded = new Product[heap.length * 2];
        System.arraycopy(heap, 0, expanded, 0, heap.length);
        heap = expanded;
    }
}

/**
 * Custom Hash Table using separate chaining (linked list per bucket)
 * for O(1) average-time barcode-to-Product lookup.
 */
class ProductHashTable {
    private static class Entry {
        final String barcode;
        Product product;
        Entry next;

        Entry(String barcode, Product product, Entry next) {
            this.barcode = barcode;
            this.product = product;
            this.next = next;
        }
    }

    private Entry[] buckets;
    private int size;
    private static final double LOAD_FACTOR_THRESHOLD = 0.75;

    public ProductHashTable(int initialCapacity) {
        this.buckets = new Entry[Math.max(8, initialCapacity)];
        this.size = 0;
    }

    private int hash(String key, int capacity) {
        int h = 0;
        for (int i = 0; i < key.length(); i++) {
            h = 31 * h + key.charAt(i);
        }
        return (h & 0x7FFFFFFF) % capacity;
    }

    /**
     * Inserts or updates a product mapped by its unique barcode.
     */
    public void put(String barcode, Product product) {
        if (barcode == null || product == null) {
            throw new IllegalArgumentException("Barcode and product must not be null.");
        }
        String normalizedKey = barcode.trim().toUpperCase();
        int index = hash(normalizedKey, buckets.length);

        Entry current = buckets[index];
        while (current != null) {
            if (current.barcode.equals(normalizedKey)) {
                current.product = product;
                return;
            }
            current = current.next;
        }

        buckets[index] = new Entry(normalizedKey, product, buckets[index]);
        size++;

        if ((double) size / buckets.length > LOAD_FACTOR_THRESHOLD) {
            resize();
        }
    }

    /**
     * Retrieves a product by barcode in O(1) average time, or null if not found.
     */
    public Product get(String barcode) {
        if (barcode == null) {
            return null;
        }
        String normalizedKey = barcode.trim().toUpperCase();
        int index = hash(normalizedKey, buckets.length);

        Entry current = buckets[index];
        while (current != null) {
            if (current.barcode.equals(normalizedKey)) {
                return current.product;
            }
            current = current.next;
        }
        return null;
    }

    public boolean contains(String barcode) {
        return get(barcode) != null;
    }

    public int size() {
        return size;
    }

    private void resize() {
        Entry[] oldBuckets = buckets;
        buckets = new Entry[oldBuckets.length * 2];
        for (Entry head : oldBuckets) {
            Entry current = head;
            while (current != null) {
                Entry next = current.next;
                int newIndex = hash(current.barcode, buckets.length);
                current.next = buckets[newIndex];
                buckets[newIndex] = current;
                current = next;
            }
        }
    }
}

/**
 * Custom LIFO Stack holding active receipt items during customer checkout.
 * Supports O(1) push (scan item) and O(1) pop (void/undo last scanned item).
 */
class ReceiptStack {
    private static class Node {
        final ReceiptItem item;
        Node next;

        Node(ReceiptItem item, Node next) {
            this.item = item;
            this.next = next;
        }
    }

    private Node top;
    private int size;

    public void push(ReceiptItem item) {
        if (item == null) {
            return;
        }
        top = new Node(item, top);
        size++;
    }

    /**
     * Voids and returns the most recently scanned item in O(1) time.
     */
    public ReceiptItem pop() {
        if (top == null) {
            return null;
        }
        ReceiptItem voided = top.item;
        top = top.next;
        size--;
        return voided;
    }

    public ReceiptItem peek() {
        return top == null ? null : top.item;
    }

    public boolean isEmpty() {
        return size == 0;
    }

    public int size() {
        return size;
    }

    public void clear() {
        top = null;
        size = 0;
    }

    /**
     * Counts units of a given barcode already scanned on the active receipt.
     */
    public int getScannedQuantityForBarcode(String barcode) {
        int total = 0;
        Node current = top;
        while (current != null) {
            if (current.item.getProduct().getBarcode().equalsIgnoreCase(barcode)) {
                total += current.item.getQuantity();
            }
            current = current.next;
        }
        return total;
    }

    /**
     * Returns items in chronological scan order (bottom of stack to top) for receipt printing.
     */
    public List<ReceiptItem> getItemsInScanOrder() {
        List<ReceiptItem> items = new ArrayList<>(size);
        Node current = top;
        while (current != null) {
            items.add(current.item);
            current = current.next;
        }
        Collections.reverse(items);
        return items;
    }
}

/**
 * Fixed-size Array structure tracking daily revenue and transaction counts
 * across all store checkout registers (registers[i]).
 */
class RegisterStatsArray {
    private final double[] registerRevenue;
    private final int[] registerTransactions;

    public RegisterStatsArray(int registerCount) {
        if (registerCount <= 0) {
            throw new IllegalArgumentException("Store must have at least 1 register.");
        }
        this.registerRevenue = new double[registerCount];
        this.registerTransactions = new int[registerCount];
    }

    /**
     * Records a completed transaction total at registers[registerIndex] in O(1) time.
     */
    public void recordSale(int registerIndex, double amount) {
        validateIndex(registerIndex);
        registerRevenue[registerIndex] += amount;
        registerTransactions[registerIndex]++;
    }

    public double getRegisterRevenue(int registerIndex) {
        validateIndex(registerIndex);
        return registerRevenue[registerIndex];
    }

    public int getRegisterTransactions(int registerIndex) {
        validateIndex(registerIndex);
        return registerTransactions[registerIndex];
    }

    public int getRegisterCount() {
        return registerRevenue.length;
    }

    /**
     * Traverses registers[0..n-1] to compute total daily store revenue.
     */
    public double getTotalRevenue() {
        double total = 0.0;
        for (int i = 0; i < registerRevenue.length; i++) {
            total += registerRevenue[i];
        }
        return total;
    }

    public int getTotalTransactions() {
        int total = 0;
        for (int i = 0; i < registerTransactions.length; i++) {
            total += registerTransactions[i];
        }
        return total;
    }

    public int getTopPerformingRegisterIndex() {
        int bestIdx = 0;
        for (int i = 1; i < registerRevenue.length; i++) {
            if (registerRevenue[i] > registerRevenue[bestIdx]) {
                bestIdx = i;
            }
        }
        return bestIdx;
    }

    private void validateIndex(int index) {
        if (index < 0 || index >= registerRevenue.length) {
            throw new IndexOutOfBoundsException("Invalid register index: " + index);
        }
    }
}

// ==================== SERVICE ====================

/**
 * Core service coordinating all 6 data structures for FreshCart Supermart.
 */
class SupermartSystem {
    public static final String STORE_NAME = "FreshCart Supermart";
    public static final int EXPRESS_MAX_ITEMS = 10;
    public static final int DEFAULT_LOW_STOCK_THRESHOLD = 10;
    public static final int REGISTER_COUNT = 4;

    private final ProductHashTable barcodeTable;
    private final InventoryBST inventoryTree;
    private final LowStockMinHeap lowStockHeap;
    private final CheckoutQueue regularLane;
    private final CheckoutQueue expressLane;
    private final RegisterStatsArray registerStats;

    private int nextCustomerId = 101;

    public SupermartSystem() {
        this.barcodeTable = new ProductHashTable(32);
        this.inventoryTree = new InventoryBST();
        this.lowStockHeap = new LowStockMinHeap(32);
        this.regularLane = new CheckoutQueue("Regular Lane", 0);
        this.expressLane = new CheckoutQueue("Express Lane (<= 10 items)", EXPRESS_MAX_ITEMS);
        this.registerStats = new RegisterStatsArray(REGISTER_COUNT);

        seedSampleData();
    }

    private void seedSampleData() {
        addProduct(new Product("BAR-1001", "Whole Milk 1L", "Dairy", 3.50, 18));
        addProduct(new Product("BAR-1002", "Sourdough Bread", "Bakery", 4.25, 7));
        addProduct(new Product("BAR-1003", "Organic Eggs 12pk", "Dairy", 5.99, 12));
        addProduct(new Product("BAR-1004", "Basmati Rice 2kg", "Grains", 8.50, 25));
        addProduct(new Product("BAR-1005", "Olive Oil 500ml", "Pantry", 12.99, 4));
        addProduct(new Product("BAR-1006", "Arabica Coffee 250g", "Beverages", 15.49, 10));
        addProduct(new Product("BAR-1007", "Fresh Apples 1kg", "Produce", 4.99, 30));
        addProduct(new Product("BAR-1008", "Cheddar Cheese", "Dairy", 6.75, 14));
        addProduct(new Product("BAR-1009", "Sparkling Water 6pk", "Beverages", 5.25, 20));
        addProduct(new Product("BAR-1010", "Laundry Detergent", "Household", 18.99, 9));

        enqueueRegular("Alice", 16);
        enqueueRegular("Bob", 24);
        enqueueExpress("Charlie", 4);
        enqueueExpress("Diana", 8);
    }

    public boolean addProduct(Product product) {
        if (product == null || barcodeTable.contains(product.getBarcode())) {
            return false;
        }
        barcodeTable.put(product.getBarcode(), product);
        inventoryTree.insert(product);
        lowStockHeap.insert(product);
        return true;
    }

    public Product lookupByBarcode(String barcode) {
        return barcodeTable.get(barcode);
    }

    public boolean restockProduct(String barcode, int addedQuantity) {
        if (addedQuantity <= 0) {
            return false;
        }
        Product product = barcodeTable.get(barcode);
        if (product == null) {
            return false;
        }
        product.setStock(product.getStock() + addedQuantity);
        lowStockHeap.onStockUpdated(product);
        return true;
    }

    public List<Product> getAllProductsSortedByPrice() {
        return inventoryTree.inorderTraversal();
    }

    public List<Product> findProductsInPriceRange(double minPrice, double maxPrice) {
        return inventoryTree.findInPriceRange(minPrice, maxPrice);
    }

    public Product getMostUrgentLowStockProduct() {
        return lowStockHeap.getMin();
    }

    public List<Product> getLowStockAlerts(int threshold) {
        return lowStockHeap.getLowStockAlerts(threshold);
    }

    public Customer enqueueRegular(String name, int itemCount) {
        Customer customer = new Customer(nextCustomerId++, name, itemCount);
        regularLane.enqueue(customer);
        return customer;
    }

    public Customer enqueueExpress(String name, int itemCount) {
        if (itemCount > EXPRESS_MAX_ITEMS) {
            return null;
        }
        Customer customer = new Customer(nextCustomerId++, name, itemCount);
        expressLane.enqueue(customer);
        return customer;
    }

    public CheckoutQueue getRegularLane() {
        return regularLane;
    }

    public CheckoutQueue getExpressLane() {
        return expressLane;
    }

    public RegisterStatsArray getRegisterStats() {
        return registerStats;
    }

    public int getProductCount() {
        return barcodeTable.size();
    }

    /**
     * Finalizes a customer checkout: deducts stock, re-heapifies the Min-Heap,
     * and records total revenue into registers[registerIndex].
     */
    public double finalizeCheckout(ReceiptStack receiptStack, int registerIndex) {
        List<ReceiptItem> items = receiptStack.getItemsInScanOrder();
        double total = 0.0;

        for (ReceiptItem item : items) {
            Product product = item.getProduct();
            int updatedStock = Math.max(0, product.getStock() - item.getQuantity());
            product.setStock(updatedStock);
            lowStockHeap.onStockUpdated(product);
            total += item.getLineTotal();
        }

        registerStats.recordSale(registerIndex, total);
        return total;
    }
}
