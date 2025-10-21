from . import db
from .models import ProductType, Product


def seed_data():
    db.create_all()

    types = [
        ("Cups", "Naturally degradable cups made from agri waste"),
        ("Buckets", "Durable, compostable buckets"),
        ("Plates", "Compostable plates from plant fibers"),
        ("Packaging", "Eco packaging using crop residue"),
    ]

    existing_types = {t.name for t in ProductType.query.all()}
    created_types = {}
    for name, desc in types:
        if name not in existing_types:
            t = ProductType(name=name, description=desc)
            db.session.add(t)
            db.session.flush()
            created_types[name] = t
        else:
            created_types[name] = ProductType.query.filter_by(name=name).first()

    products = [
        ("Areca Leaf Cup 250ml", "Biodegradable cup from areca leaf", 149, "Cups"),
        ("Bagasse Cup 300ml", "Sugarcane bagasse based cup", 199, "Cups"),
        ("Rice Husk Bucket 10L", "Sturdy, compostable bucket", 1299, "Buckets"),
        ("Wheat Bran Plate 10in", "Edible, compostable plate", 299, "Plates"),
        ("Bagasse Clamshell Box", "Eco takeaway box", 249, "Packaging"),
    ]

    existing_products = {(p.name, p.type_id) for p in Product.query.all()}
    for name, desc, price_cents, type_name in products:
        type_obj = created_types[type_name]
        key = (name, type_obj.id)
        if key in existing_products:
            continue
        db.session.add(
            Product(
                name=name,
                description=desc,
                price_cents=price_cents,
                image_url=None,
                type_id=type_obj.id,
            )
        )

    db.session.commit()
