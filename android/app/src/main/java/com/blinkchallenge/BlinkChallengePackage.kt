package com.blinkchallenge

import com.blinkchallenge.camera.BlinkCameraViewManager
import com.blinkchallenge.eyeshape.EyeShapeModule
import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.facebook.react.uimanager.ViewManager

/**
 * Registers native view managers and modules for Blink Challenge.
 */
class BlinkChallengePackage : BaseReactPackage() {

    override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? {
        return when (name) {
            FeedbackModule.NAME -> FeedbackModule(reactContext)
            EyeShapeModule.NAME -> EyeShapeModule(reactContext)
            else -> null
        }
    }

    override fun getReactModuleInfoProvider(): ReactModuleInfoProvider {
        return ReactModuleInfoProvider {
            mapOf(
                FeedbackModule.NAME to ReactModuleInfo(
                    FeedbackModule.NAME,
                    FeedbackModule::class.java.name,
                    false,
                    false,
                    false,
                    false
                ),
                EyeShapeModule.NAME to ReactModuleInfo(
                    EyeShapeModule.NAME,
                    EyeShapeModule::class.java.name,
                    false,
                    false,
                    false,
                    false
                )
            )
        }
    }

    override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> {
        return listOf(BlinkCameraViewManager())
    }
}
