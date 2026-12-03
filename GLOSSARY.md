# TBloom Cake

Domain terminology for the TBloom Cake catalog-based custom cake ordering system.

## Language

**Catalog Product**:
A customizable cake or cupcake item managed by an Admin with a base price and allowed **Size**, **Flavor**, and **Filling** options.
_Avoid_: SKU, custom builder item

**Cupcake Box**:
A fixed-quantity package of cupcakes (such as Box of 6 or Box of 12) modeled as a **Size** option on a cupcake **Catalog Product**, ordered with a single **Flavor** and **Filling** combination.
_Avoid_: Loose cupcake, single cupcake, mix-flavor box

**Custom Order**:
An out-of-catalog request (such as mixed-flavor cupcake boxes or bespoke designs) handled directly via the seller's WhatsApp CTA rather than the website checkout stepper.
_Avoid_: Website order, cart order

**Daily Capacity**:
The maximum number of **Catalog Product** units (whole cakes or **Cupcake Box** packages, weighted equally at 1 unit each) the kitchen can produce on a single calendar date in `Asia/Jakarta`.
_Avoid_: Hourly quota, ingredient stock
