Pod::Spec.new do |s|
  s.name           = 'GrowthNative'
  s.version        = '1.0.0'
  s.summary        = 'Local reminder notifications, the system rating prompt and the in-app App Store product sheet'
  s.description    = s.summary
  s.author         = 'Modern Life Studio'
  s.homepage       = 'https://modernlife.studio'
  s.license        = { :type => 'MIT' }
  s.platforms      = { :ios => '15.1' }
  s.source         = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'SafariServices', 'StoreKit', 'UserNotifications'
  s.source_files   = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES', 'SWIFT_COMPILATION_MODE' => 'wholemodule' }
end
