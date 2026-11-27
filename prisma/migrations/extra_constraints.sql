-- Hard database-level guarantees so concurrency bugs can never oversell stock.
ALTER TABLE "Inventory" ADD CONSTRAINT inventory_onhand_nonneg CHECK ("onHand" >= 0);
ALTER TABLE "Inventory" ADD CONSTRAINT inventory_reserved_nonneg CHECK ("reserved" >= 0);
ALTER TABLE "Inventory" ADD CONSTRAINT inventory_reserved_lte_onhand CHECK ("reserved" <= "onHand");
ALTER TABLE "Product" ADD CONSTRAINT product_price_nonneg CHECK ("priceMinor" >= 0);
ALTER TABLE "Order" ADD CONSTRAINT order_total_nonneg CHECK ("totalMinor" >= 0);
ALTER TABLE "Review" ADD CONSTRAINT review_rating_range CHECK ("rating" BETWEEN 1 AND 5);
