from wtforms import Form, StringField, TextAreaField, IntegerField, validators


class CheckoutForm(Form):
    name = StringField("Full Name", [validators.DataRequired(), validators.Length(max=120)])
    email = StringField("Email", [validators.DataRequired(), validators.Email(), validators.Length(max=255)])
    phone = StringField("Phone", [validators.Optional(), validators.Length(max=40)])
    address_line1 = StringField("Address Line 1", [validators.DataRequired(), validators.Length(max=255)])
    address_line2 = StringField("Address Line 2", [validators.Optional(), validators.Length(max=255)])
    city = StringField("City", [validators.DataRequired(), validators.Length(max=100)])
    state = StringField("State", [validators.DataRequired(), validators.Length(max=100)])
    postal_code = StringField("Postal Code", [validators.DataRequired(), validators.Length(max=20)])
    country = StringField("Country", [validators.DataRequired(), validators.Length(max=100)])
