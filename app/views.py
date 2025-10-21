from __future__ import annotations
from flask import Blueprint, render_template, request, redirect, url_for, session, flash
from . import db
from .models import Product, ProductType, Customer, Order, OrderItem
from .forms import CheckoutForm

bp = Blueprint("main", __name__)


@bp.app_template_filter("price")
def price_filter(cents: int) -> str:
    return f"${cents/100:.2f}"


@bp.before_app_request
def ensure_cart():
    session.setdefault("cart", {})  # {product_id: quantity}


@bp.route("/")
def index():
    type_id = request.args.get("type", type=int)
    product_types = ProductType.query.order_by(ProductType.name).all()
    query = Product.query
    if type_id:
        query = query.filter_by(type_id=type_id)
    products = query.order_by(Product.name).all()
    return render_template("index.html", product_types=product_types, products=products, active_type=type_id)


@bp.route("/cart")
def cart_view():
    cart = session.get("cart", {})
    product_ids = list(map(int, cart.keys()))
    products = Product.query.filter(Product.id.in_(product_ids)).all() if product_ids else []
    items = []
    total_cents = 0
    for product in products:
        qty = int(cart.get(str(product.id), 0))
        line_total = qty * product.price_cents
        items.append({"product": product, "quantity": qty, "line_total": line_total})
        total_cents += line_total
    return render_template("cart.html", items=items, total_cents=total_cents)


@bp.route("/add_to_cart/<int:product_id>", methods=["POST"]) 
def add_to_cart(product_id: int):
    product = Product.query.get_or_404(product_id)
    cart = session.setdefault("cart", {})
    current_qty = int(cart.get(str(product_id), 0))
    cart[str(product_id)] = current_qty + 1
    session.modified = True
    flash(f"Added {product.name} to cart.", "success")
    return redirect(request.referrer or url_for("main.index"))


@bp.route("/update_cart", methods=["POST"]) 
def update_cart():
    cart = {}
    for key, value in request.form.items():
        if key.startswith("qty_"):
            product_id = key.split("_", 1)[1]
            try:
                qty = max(0, int(value))
            except ValueError:
                qty = 0
            if qty > 0:
                cart[product_id] = qty
    session["cart"] = cart
    session.modified = True
    flash("Cart updated.", "info")
    return redirect(url_for("main.cart_view"))


@bp.route("/checkout", methods=["GET", "POST"]) 
def checkout():
    cart = session.get("cart", {})
    if not cart:
        flash("Your cart is empty.", "warning")
        return redirect(url_for("main.index"))

    form = CheckoutForm(request.form)
    if request.method == "POST" and form.validate():
        # Calculate totals and create records
        product_ids = list(map(int, cart.keys()))
        products = Product.query.filter(Product.id.in_(product_ids)).all()
        total_cents = 0
        order_items: list[OrderItem] = []
        product_map = {p.id: p for p in products}
        for pid_str, qty in cart.items():
            pid = int(pid_str)
            product = product_map.get(pid)
            if not product:
                continue
            qty = int(qty)
            line_total = qty * product.price_cents
            total_cents += line_total
            order_items.append(OrderItem(product_id=pid, quantity=qty, unit_price_cents=product.price_cents))

        customer = Customer(
            name=form.name.data,
            email=form.email.data,
            phone=form.phone.data,
            address_line1=form.address_line1.data,
            address_line2=form.address_line2.data or None,
            city=form.city.data,
            state=form.state.data,
            postal_code=form.postal_code.data,
            country=form.country.data,
        )
        db.session.add(customer)
        db.session.flush()

        order = Order(customer_id=customer.id, total_cents=total_cents)
        db.session.add(order)
        db.session.flush()

        for item in order_items:
            item.order_id = order.id
            db.session.add(item)

        db.session.commit()

        session["cart"] = {}
        session.modified = True

        flash("Order placed successfully!", "success")
        return redirect(url_for("main.order_details", order_id=order.id))

    return render_template("checkout.html", form=form)


@bp.route("/orders/<int:order_id>") 
def order_details(order_id: int):
    order = Order.query.get_or_404(order_id)
    items = order.items
    return render_template("order_details.html", order=order, items=items)
