Shoulda::Matchers.configure do |config|
  config.integrate do |with|
    with.test_framework :minitest
    with.library :rails
  end
end

# shoulda-context 2.0.0 calls `executable` on the reporter instance, but Rails 8.1
# only defines it on the class (NameError on any test failure). Remove once fixed upstream.
if defined?(Rails::TestUnitReporter) && !Rails::TestUnitReporter.method_defined?(:executable, true)
  Rails::TestUnitReporter.class_eval do
    delegate :executable, to: :class
  end
end
