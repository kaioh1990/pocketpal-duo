#import <UIKit/UIKit.h>
#import <PocketPalSpecs/PocketPalSpecs.h>
#import <React/RCTInvalidating.h>
// PocketPal-Swift.h re-declares the app's other Swift classes (DeepLinkModule,
// ReactNativeDelegate); import their ObjC superclasses first so the header compiles.
#import <React/RCTEventEmitter.h>
#import <React/RCTDefaultReactNativeFactoryDelegate.h>
#import "PocketPal-Swift.h"

@interface ReservedRegions : NativeReservedRegionsSpecBase <NativeReservedRegionsSpec, RCTInvalidating>
@property (atomic, copy) NSDictionary *regions;
@end

@implementation ReservedRegions {
  PPRegionProbe *_probe;
}

RCT_EXPORT_MODULE(ReservedRegions)

+ (BOOL)requiresMainQueueSetup
{
  return YES;
}

- (instancetype)init
{
  if ((self = [super init])) {
    _probe = [[PPRegionProbe alloc] initWithFrame:CGRectZero];
    __weak ReservedRegions *weakSelf = self;
    _probe.onChange = ^(NSDictionary *snapshot, BOOL notify) {
      ReservedRegions *module = weakSelf;
      module.regions = snapshot;
      if (notify && module) {
        [module publish:snapshot];
      }
    };
    [_probe attach];
    self.regions = [_probe snapshot];
  }
  return self;
}

// Codegen installs the emitter on the JS thread after main-queue setup.
- (void)setEventEmitterCallback:(EventEmitterCallbackWrapper *)callback
{
  @synchronized (self) {
    [super setEventEmitterCallback:callback];
  }
}

- (void)publish:(NSDictionary *)snapshot
{
  @synchronized (self) {
    if (_eventEmitterCallback) {
      [self emitReservedRegionsChanged:snapshot];
    }
  }
}

// Synchronous JS reads never dispatch to or wait on the UI thread.
- (NSDictionary *)getRegions
{
  return self.regions;
}

- (void)invalidate
{
  PPRegionProbe *probe = _probe;
  dispatch_async(dispatch_get_main_queue(), ^{
    probe.onChange = nil;
    [probe detach];
  });
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeReservedRegionsSpecJSI>(params);
}

@end
