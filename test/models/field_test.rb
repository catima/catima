require "test_helper"

class FieldTest < ActiveSupport::TestCase
  should validate_presence_of(:field_set)
  should validate_presence_of(:slug)

  should validate_uniqueness_of(:slug).scoped_to(:field_set_id)
  should allow_value("hey").for(:slug)
  should_not allow_value("under_score").for(:slug)

  test "only one field can be primary per type" do
    title = fields(:one_title)
    summary = fields(:one_summary)

    assert(title.primary?)
    refute(summary.primary?)

    summary.update!(:primary => true)

    refute(title.reload.primary?)
    assert(summary.reload.primary?)

    # Field in another item type is not affected
    assert(fields(:one_author_name).primary?)
  end

  test "generates and assigns uuid" do
    SecureRandom.stubs(:uuid => "1234-abcd")

    field = Field::Text.create!(
      :field_set => item_types(:two_author),
      :name_en => "Text",
      :name_plural_en => "Texts",
      :slug => "text"
    )
    assert_equal("_1234_abcd", field.uuid)
  end

  test "given catalog supporting one locale, validates names for it" do
    it = item_types(:one_author) # supports only :en
    field = Field::Text.new(:field_set => it, :slug => "test-validation")

    refute(field.valid?)

    field.name_en = "Person"
    field.name_plural_en = "People"
    assert(field.valid?)
  end

  test "given catalog supporting many locales, validates names for all" do
    it = item_types(:multilingual_author)
    field = Field::Text.new(:field_set => it, :slug => "test-validation")

    refute(field.valid?)

    field.name_de = "Mensch"
    field.name_plural_de = "Menschen"
    field.name_en = "Person"
    field.name_plural_en = "People"
    field.name_fr = "Personne"
    field.name_plural_fr = "Personnes"
    field.name_it = "Persona"
    field.name_plural_it = "Persone"
    assert(field.valid?)
  end

  test "fields can't be primary if not human readable" do
    text_field = fields(:one_title)
    text_field.formatted_text = "1"
    text_field.primary = true

    assert(text_field.save!)

    refute(text_field.primary)
  end

  test "#applicable_to_item covers the categories of every choice selected in a multiple choice set" do
    type_field = fields(:nested_vehicle_type)
    type_field.update!(:multiple => true)

    truck = Category.create!(:catalog => catalogs(:nested), :name => "Truck")
    truck_choice = Choice.create!(
      :catalog => catalogs(:nested),
      :choice_set => choice_sets(:nested_vehicle_types),
      :category => truck,
      :short_name_en => "Truck",
      :long_name_en => "Truck"
    )
    truck_axles = Field::Int.create!(
      :field_set => truck,
      :name_en => "Number of axles",
      :name_plural_en => "Numbers of axles",
      :slug => "axles"
    )

    selected = [choices(:nested_bicycle), choices(:nested_car), truck_choice]
    item = Item.find(items(:nested_vehicle_red_car).id)
    item.data[type_field.uuid] = selected.map { |choice| choice.id.to_s }

    # Check that all fields are considered and not just the first one
    # (alphabetically "Bicycle"). So the Car and Truck sub-form fields should
    # be included.
    assert(fields(:nested_bicycle_speeds).applicable_to_item(item))
    assert(fields(:nested_car_cupholders).applicable_to_item(item))
    assert(fields(:nested_car_color).applicable_to_item(item))
    assert(truck_axles.applicable_to_item(item))

    applicable = item.applicable_fields.map(&:id)
    assert_includes(applicable, fields(:nested_car_cupholders).id)
    assert_includes(applicable, truck_axles.id)

    # A category whose choice is not selected stays out.
    item = Item.find(items(:nested_vehicle_red_car).id)
    item.data[type_field.uuid] = [choices(:nested_bicycle), truck_choice].map { |choice| choice.id.to_s }
    refute(fields(:nested_car_cupholders).applicable_to_item(item))
    assert(truck_axles.applicable_to_item(item))
  end
end
