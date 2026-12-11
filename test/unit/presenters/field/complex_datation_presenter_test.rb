require "test_helper"

class Field::ComplexDatationPresenterTest < ActionView::TestCase
  include ItemsHelper

  setup do
    @item = items(:complex_datation_choice_1_1_300)
    @field = Field.find ActiveRecord::FixtureSet.identify(:complex_datation)
    @child_choice = choices(:datation_300_400)
    @item.data["complex_datation_uuid"] = {
      "to" => {}, "from" => {},
      "selected_format" => "datation_choice",
      "selected_choices" => { "value" => [@child_choice.id.to_s] }
    }
  end

  test ".options_for_item_view is compact for list and display name views only" do
    assert_equal({}, Field::ComplexDatationPresenter.options_for_item_view(:item_view))
    assert_equal({ style: :compact }, Field::ComplexDatationPresenter.options_for_item_view(:list_view))
    assert_equal({ style: :compact }, Field::ComplexDatationPresenter.options_for_item_view(:display_name))
  end

  test "#value with hierarchy hides the parent by default" do
    presenter = Field::ComplexDatationPresenter.new(self, @item, @field)
    html = Nokogiri::HTML.fragment(presenter.value)

    assert_equal 1, html.css('[data-controller="hierarchy-revealable"]').size
    visible, hidden = html.css('[data-hierarchy-revealable-target="choice"]')
    assert_nil visible['style']
    assert_equal "display: none", hidden['style']
    assert_includes visible.text, "Datation 300 - 400"
    assert_includes visible.css('.fa-caret-right').to_s, "toggle-hierarchy"
    assert_includes hidden.text, "Datation 100 - 500 / Datation 300 - 400"
  end

  test "#value for a root choice shows its label" do
    @item.data["complex_datation_uuid"]["selected_choices"]["value"] = [choices(:datation_1_january_300).id.to_s]
    presenter = Field::ComplexDatationPresenter.new(self, @item, @field)
    html = Nokogiri::HTML.fragment(presenter.value)

    assert_includes html.text, "Datation 1 Janvier 300"
  end

  test "#value compact shows the links without hierarchy" do
    presenter = Field::ComplexDatationPresenter.new(self, @item, @field, { style: :compact })

    assert_includes presenter.value, ">Datation 300 - 400</a>"
    refute_includes presenter.value, "Datation 100 - 500"
  end

  test "#value compact with no_links shows only the selected choice short name" do
    presenter = Field::ComplexDatationPresenter.new(self, @item, @field, { style: :compact, no_links: true })

    assert_equal "Datation 300 - 400", presenter.value
  end
end
