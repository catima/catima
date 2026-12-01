require 'test_helper'

class AdvancedSearchConfigurationTest < ActiveSupport::TestCase
  test "map_height defaults to 600" do
    assert_equal 600, AdvancedSearchConfiguration.new.map_height
    assert_equal 600, AdvancedSearchConfiguration.new(height: "").map_height
  end

  test "map_height uses the configured height" do
    assert_equal 650, AdvancedSearchConfiguration.new(height: "650").map_height
  end
end
