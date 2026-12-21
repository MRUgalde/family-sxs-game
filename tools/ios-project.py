#!/usr/bin/env python3
"""Writes ios/Aurrera.xcodeproj/project.pbxproj (one app target, no packages). Run once; Xcode owns it after."""
import hashlib, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def I(name): return hashlib.md5(name.encode()).hexdigest()[:24].upper()
SW = ['AppDelegate.swift', 'GameViewController.swift', 'AppScheme.swift']
P = {k: I(k) for k in ['project', 'main', 'group', 'products', 'app', 'target', 'src', 'res', 'fw', 'pcl', 'tcl', 'pdbg', 'prel', 'tdbg', 'trel',
                       'assets', 'web', 'info', 'assets.b', 'web.b'] + SW + [s + '.b' for s in SW]}
common_dbg = """ALWAYS_SEARCH_USER_PATHS = NO;
				CLANG_ENABLE_MODULES = YES;
				CLANG_ENABLE_OBJC_ARC = YES;
				COPY_PHASE_STRIP = NO;
				DEBUG_INFORMATION_FORMAT = dwarf;
				ENABLE_STRICT_OBJC_MSGSEND = YES;
				ENABLE_TESTABILITY = YES;
				GCC_OPTIMIZATION_LEVEL = 0;
				GCC_PREPROCESSOR_DEFINITIONS = ("DEBUG=1", "$(inherited)");
				IPHONEOS_DEPLOYMENT_TARGET = 16.0;
				MTL_ENABLE_DEBUG_INFO = INCLUDE_SOURCE;
				ONLY_ACTIVE_ARCH = YES;
				SDKROOT = iphoneos;
				SWIFT_ACTIVE_COMPILATION_CONDITIONS = DEBUG;
				SWIFT_OPTIMIZATION_LEVEL = "-Onone";"""
common_rel = """ALWAYS_SEARCH_USER_PATHS = NO;
				CLANG_ENABLE_MODULES = YES;
				CLANG_ENABLE_OBJC_ARC = YES;
				COPY_PHASE_STRIP = NO;
				DEBUG_INFORMATION_FORMAT = "dwarf-with-dsym";
				ENABLE_NS_ASSERTIONS = NO;
				ENABLE_STRICT_OBJC_MSGSEND = YES;
				IPHONEOS_DEPLOYMENT_TARGET = 16.0;
				MTL_ENABLE_DEBUG_INFO = NO;
				SDKROOT = iphoneos;
				SWIFT_COMPILATION_MODE = wholemodule;
				SWIFT_OPTIMIZATION_LEVEL = "-O";
				VALIDATE_PRODUCT = YES;"""
target_set = """ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES = "AppIcon-Hex";
				ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon;
				ASSETCATALOG_COMPILER_GLOBAL_ACCENT_COLOR_NAME = AccentColor;
				ASSETCATALOG_COMPILER_INCLUDE_ALL_APPICON_ASSETS = YES;
				CODE_SIGN_STYLE = Automatic;
				CURRENT_PROJECT_VERSION = 1;
				DEVELOPMENT_TEAM = "";
				ENABLE_PREVIEWS = NO;
				GENERATE_INFOPLIST_FILE = NO;
				INFOPLIST_FILE = Aurrera/Info.plist;
				IPHONEOS_DEPLOYMENT_TARGET = 16.0;
				LD_RUNPATH_SEARCH_PATHS = ("$(inherited)", "@executable_path/Frameworks");
				MARKETING_VERSION = 1.0;
				PRODUCT_BUNDLE_IDENTIFIER = "net.mrugalde.aurrera";
				PRODUCT_NAME = Aurrera;
				SUPPORTED_PLATFORMS = "iphoneos iphonesimulator";
				SUPPORTS_MACCATALYST = NO;
				SWIFT_EMIT_LOC_STRINGS = NO;
				SWIFT_VERSION = 5.0;
				TARGETED_DEVICE_FAMILY = 1;"""
fref = '\n'.join(f'\t\t{P[s]} /* {s} */ = {{isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = {s}; sourceTree = "<group>"; }};' for s in SW)
bfile = '\n'.join(f'\t\t{P[s+".b"]} /* {s} in Sources */ = {{isa = PBXBuildFile; fileRef = {P[s]} /* {s} */; }};' for s in SW)
out = f"""// !$*UTF8*$!
{{
	archiveVersion = 1;
	classes = {{
	}};
	objectVersion = 56;
	objects = {{

/* Begin PBXBuildFile section */
{bfile}
		{P['assets.b']} /* Assets.xcassets in Resources */ = {{isa = PBXBuildFile; fileRef = {P['assets']} /* Assets.xcassets */; }};
		{P['web.b']} /* Web in Resources */ = {{isa = PBXBuildFile; fileRef = {P['web']} /* Web */; }};
/* End PBXBuildFile section */

/* Begin PBXFileReference section */
		{P['app']} /* Aurrera.app */ = {{isa = PBXFileReference; explicitFileType = wrapper.application; includeInIndex = 0; path = Aurrera.app; sourceTree = BUILT_PRODUCTS_DIR; }};
{fref}
		{P['assets']} /* Assets.xcassets */ = {{isa = PBXFileReference; lastKnownFileType = folder.assetcatalog; path = Assets.xcassets; sourceTree = "<group>"; }};
		{P['web']} /* Web */ = {{isa = PBXFileReference; lastKnownFileType = folder; path = Web; sourceTree = "<group>"; }};
		{P['info']} /* Info.plist */ = {{isa = PBXFileReference; lastKnownFileType = text.plist.xml; path = Info.plist; sourceTree = "<group>"; }};
/* End PBXFileReference section */

/* Begin PBXFrameworksBuildPhase section */
		{P['fw']} /* Frameworks */ = {{
			isa = PBXFrameworksBuildPhase;
			buildActionMask = 2147483647;
			files = (
			);
			runOnlyForDeploymentPostprocessing = 0;
		}};
/* End PBXFrameworksBuildPhase section */

/* Begin PBXGroup section */
		{P['main']} = {{
			isa = PBXGroup;
			children = (
				{P['group']} /* Aurrera */,
				{P['products']} /* Products */,
			);
			sourceTree = "<group>";
		}};
		{P['products']} /* Products */ = {{
			isa = PBXGroup;
			children = (
				{P['app']} /* Aurrera.app */,
			);
			name = Products;
			sourceTree = "<group>";
		}};
		{P['group']} /* Aurrera */ = {{
			isa = PBXGroup;
			children = (
{chr(10).join(f'				{P[s]} /* {s} */,' for s in SW)}
				{P['assets']} /* Assets.xcassets */,
				{P['web']} /* Web */,
				{P['info']} /* Info.plist */,
			);
			path = Aurrera;
			sourceTree = "<group>";
		}};
/* End PBXGroup section */

/* Begin PBXNativeTarget section */
		{P['target']} /* Aurrera */ = {{
			isa = PBXNativeTarget;
			buildConfigurationList = {P['tcl']} /* Build configuration list for PBXNativeTarget "Aurrera" */;
			buildPhases = (
				{P['src']} /* Sources */,
				{P['fw']} /* Frameworks */,
				{P['res']} /* Resources */,
			);
			buildRules = (
			);
			dependencies = (
			);
			name = Aurrera;
			productName = Aurrera;
			productReference = {P['app']} /* Aurrera.app */;
			productType = "com.apple.product-type.application";
		}};
/* End PBXNativeTarget section */

/* Begin PBXProject section */
		{P['project']} /* Project object */ = {{
			isa = PBXProject;
			attributes = {{
				BuildIndependentTargetsInParallel = 1;
				LastSwiftUpdateCheck = 1500;
				LastUpgradeCheck = 1500;
				TargetAttributes = {{
					{P['target']} = {{
						CreatedOnToolsVersion = 15.0;
					}};
				}};
			}};
			buildConfigurationList = {P['pcl']} /* Build configuration list for PBXProject "Aurrera" */;
			compatibilityVersion = "Xcode 14.0";
			developmentRegion = en;
			hasScannedForEncodings = 0;
			knownRegions = (
				en,
				Base,
			);
			mainGroup = {P['main']};
			productRefGroup = {P['products']} /* Products */;
			projectDirPath = "";
			projectRoot = "";
			targets = (
				{P['target']} /* Aurrera */,
			);
		}};
/* End PBXProject section */

/* Begin PBXResourcesBuildPhase section */
		{P['res']} /* Resources */ = {{
			isa = PBXResourcesBuildPhase;
			buildActionMask = 2147483647;
			files = (
				{P['assets.b']} /* Assets.xcassets in Resources */,
				{P['web.b']} /* Web in Resources */,
			);
			runOnlyForDeploymentPostprocessing = 0;
		}};
/* End PBXResourcesBuildPhase section */

/* Begin PBXSourcesBuildPhase section */
		{P['src']} /* Sources */ = {{
			isa = PBXSourcesBuildPhase;
			buildActionMask = 2147483647;
			files = (
{chr(10).join(f'				{P[s+".b"]} /* {s} in Sources */,' for s in SW)}
			);
			runOnlyForDeploymentPostprocessing = 0;
		}};
/* End PBXSourcesBuildPhase section */

/* Begin XCBuildConfiguration section */
		{P['pdbg']} /* Debug */ = {{
			isa = XCBuildConfiguration;
			buildSettings = {{
				{common_dbg}
			}};
			name = Debug;
		}};
		{P['prel']} /* Release */ = {{
			isa = XCBuildConfiguration;
			buildSettings = {{
				{common_rel}
			}};
			name = Release;
		}};
		{P['tdbg']} /* Debug */ = {{
			isa = XCBuildConfiguration;
			buildSettings = {{
				{target_set}
			}};
			name = Debug;
		}};
		{P['trel']} /* Release */ = {{
			isa = XCBuildConfiguration;
			buildSettings = {{
				{target_set}
			}};
			name = Release;
		}};
/* End XCBuildConfiguration section */

/* Begin XCConfigurationList section */
		{P['pcl']} /* Build configuration list for PBXProject "Aurrera" */ = {{
			isa = XCConfigurationList;
			buildConfigurations = (
				{P['pdbg']} /* Debug */,
				{P['prel']} /* Release */,
			);
			defaultConfigurationIsVisible = 0;
			defaultConfigurationName = Release;
		}};
		{P['tcl']} /* Build configuration list for PBXNativeTarget "Aurrera" */ = {{
			isa = XCConfigurationList;
			buildConfigurations = (
				{P['tdbg']} /* Debug */,
				{P['trel']} /* Release */,
			);
			defaultConfigurationIsVisible = 0;
			defaultConfigurationName = Release;
		}};
/* End XCConfigurationList section */
	}};
	rootObject = {P['project']} /* Project object */;
}}
"""
open(os.path.join(ROOT, 'ios', 'Aurrera.xcodeproj', 'project.pbxproj'), 'w').write(out)
print('wrote project.pbxproj')
