const fs = require("fs");
const path = require("path");
const { withAndroidManifest, withDangerousMod, withMainApplication } = require("@expo/config-plugins");

const WIDGET_PROVIDER = ".weatherwidget.WeatherWidgetProvider";

const filesFor = (packageName) => {
  const kotlinPackage = `${packageName}.weatherwidget`;

  return {
    "WeatherWidgetModule.kt": `package ${kotlinPackage}

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReadableMap

class WeatherWidgetModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
  override fun getName() = "WeatherWidget"

  @ReactMethod
  fun update(data: ReadableMap, promise: Promise) {
    try {
      val preferences = reactApplicationContext.getSharedPreferences(WeatherWidgetProvider.PREFERENCES_NAME, 0)
      val editor = preferences.edit()
      listOf("city", "temperature", "condition", "feelsLike", "rainProbability", "recommendation").forEach { key ->
        editor.putString(key, if (data.hasKey(key) && !data.isNull(key)) data.getString(key) ?: "" else "")
      }
      editor.apply()
      WeatherWidgetProvider.updateAll(reactApplicationContext)
      promise.resolve(null)
    } catch (error: Exception) {
      promise.reject("WEATHER_WIDGET_UPDATE_FAILED", "Unable to update the weather widget", error)
    }
  }
}
`,
    "WeatherWidgetPackage.kt": `package ${kotlinPackage}

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class WeatherWidgetPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(WeatherWidgetModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}
`,
    "WeatherWidgetProvider.kt": `package ${kotlinPackage}

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import ${packageName}.R

class WeatherWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
    appWidgetIds.forEach { updateWidget(context, it) }
  }

  companion object {
    const val PREFERENCES_NAME = "weatherwise_widget_cache_v1"

    fun updateAll(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val component = ComponentName(context, WeatherWidgetProvider::class.java)
      manager.getAppWidgetIds(component).forEach { updateWidget(context, it) }
    }

    private fun updateWidget(context: Context, widgetId: Int) {
      val cached = context.getSharedPreferences(PREFERENCES_NAME, 0)
      val views = RemoteViews(context.packageName, R.layout.weatherwise_widget)
      views.setTextViewText(R.id.widget_city, cached.getString("city", "WeatherWise"))
      views.setTextViewText(R.id.widget_temperature, cached.getString("temperature", "--") + "°")
      views.setTextViewText(R.id.widget_condition, cached.getString("condition", "Open WeatherWise to refresh"))
      views.setTextViewText(R.id.widget_feels_like, "Feels like " + cached.getString("feelsLike", "--") + "°")
      views.setTextViewText(R.id.widget_rain_probability, "Rain " + cached.getString("rainProbability", "--") + "%")
      views.setTextViewText(R.id.widget_recommendation, cached.getString("recommendation", "No active weather recommendation"))

      val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)
        ?.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        ?: Intent()
      val pendingIntent = PendingIntent.getActivity(
        context,
        0,
        launchIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      views.setOnClickPendingIntent(R.id.widget_root, pendingIntent)
      AppWidgetManager.getInstance(context).updateAppWidget(widgetId, views)
    }
  }
}
`,
  };
};

const resourceFiles = {
  "weatherwise_widget.xml": `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
  android:initialLayout="@layout/weatherwise_widget"
  android:minWidth="250dp"
  android:minHeight="110dp"
  android:resizeMode="horizontal|vertical"
  android:widgetCategory="home_screen" />
`,
  "weatherwise_widget.xml.layout": `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
  android:id="@+id/widget_root"
  android:layout_width="match_parent"
  android:layout_height="match_parent"
  android:orientation="vertical"
  android:padding="12dp"
  android:background="@drawable/weatherwise_widget_background">
  <TextView android:id="@+id/widget_city" android:layout_width="match_parent" android:layout_height="wrap_content" android:textColor="#FFFFFF" android:textSize="15sp" android:textStyle="bold" />
  <TextView android:id="@+id/widget_temperature" android:layout_width="match_parent" android:layout_height="wrap_content" android:textColor="#FFFFFF" android:textSize="36sp" android:textStyle="bold" />
  <TextView android:id="@+id/widget_condition" android:layout_width="match_parent" android:layout_height="wrap_content" android:textColor="#D8F5F4" android:textSize="14sp" />
  <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="horizontal">
    <TextView android:id="@+id/widget_feels_like" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:textColor="#FFFFFF" android:textSize="12sp" />
    <TextView android:id="@+id/widget_rain_probability" android:layout_width="wrap_content" android:layout_height="wrap_content" android:textColor="#FFFFFF" android:textSize="12sp" />
  </LinearLayout>
  <TextView android:id="@+id/widget_recommendation" android:layout_width="match_parent" android:layout_height="wrap_content" android:layout_marginTop="6dp" android:maxLines="2" android:ellipsize="end" android:textColor="#FFFFFF" android:textSize="12sp" />
</LinearLayout>
`,
  "weatherwise_widget_background.xml": `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
  <solid android:color="#075B72" />
  <corners android:radius="20dp" />
</shape>
`,
};

const patchMainApplication = (contents, packageName) => {
  if (contents.includes("WeatherWidgetPackage") && contents.includes("packages.add(WeatherWidgetPackage())")) {
    return contents;
  }

  let nextContents = contents;
  if (!nextContents.includes("WeatherWidgetPackage")) {
    nextContents = nextContents.replace(
      "import com.facebook.react.defaults.DefaultReactNativeHost",
      `import ${packageName}.weatherwidget.WeatherWidgetPackage\nimport com.facebook.react.defaults.DefaultReactNativeHost`
    );
  }

  if (!nextContents.includes("packages.add(WeatherWidgetPackage())")) {
    nextContents = nextContents.replace(
      "val packages = PackageList(this).packages",
      "val packages = PackageList(this).packages\n            packages.add(WeatherWidgetPackage())"
    );
  }

  return nextContents;
};

module.exports = (config) => {
  const packageName = config.android?.package;
  if (!packageName) {
    throw new Error("WeatherWise widget requires expo.android.package to be set.");
  }

  config = withAndroidManifest(config, (androidConfig) => {
    const application = androidConfig.modResults.manifest.application?.[0];
    application.receiver = application.receiver || [];
    if (!application.receiver.some((receiver) => receiver.$?.["android:name"] === WIDGET_PROVIDER)) {
      application.receiver.push({
        $: { "android:name": WIDGET_PROVIDER, "android:exported": "true" },
        "intent-filter": [{ action: [{ $: { "android:name": "android.appwidget.action.APPWIDGET_UPDATE" } }] }],
        "meta-data": [{ $: { "android:name": "android.appwidget.provider", "android:resource": "@xml/weatherwise_widget" } }],
      });
    }
    return androidConfig;
  });

  config = withMainApplication(config, (androidConfig) => {
    const contents = androidConfig.modResults.contents;
    if (!contents.includes("WeatherWidgetPackage") || !contents.includes("packages.add(WeatherWidgetPackage())")) {
      androidConfig.modResults.contents = patchMainApplication(contents, packageName);
    }
    return androidConfig;
  });

  return withDangerousMod(config, ["android", async (androidConfig) => {
    const androidRoot = androidConfig.modRequest.platformProjectRoot;
    const sourceRoot = path.join(androidRoot, "app", "src", "main", "java", ...packageName.split("."), "weatherwidget");
    const resourceRoot = path.join(androidRoot, "app", "src", "main", "res");
    const mainApplicationFile = path.join(androidRoot, "app", "src", "main", "java", ...packageName.split("."), "MainApplication.kt");

    fs.mkdirSync(sourceRoot, { recursive: true });
    Object.entries(filesFor(packageName)).forEach(([name, contents]) => fs.writeFileSync(path.join(sourceRoot, name), contents));

    if (fs.existsSync(mainApplicationFile)) {
      let mainApplicationContents = fs.readFileSync(mainApplicationFile, "utf8");
      if (!mainApplicationContents.includes("WeatherWidgetPackage") || !mainApplicationContents.includes("packages.add(WeatherWidgetPackage())")) {
        mainApplicationContents = patchMainApplication(mainApplicationContents, packageName);
        fs.writeFileSync(mainApplicationFile, mainApplicationContents);
      }
    }

    fs.mkdirSync(path.join(resourceRoot, "xml"), { recursive: true });
    fs.mkdirSync(path.join(resourceRoot, "layout"), { recursive: true });
    fs.mkdirSync(path.join(resourceRoot, "drawable"), { recursive: true });
    fs.writeFileSync(path.join(resourceRoot, "xml", "weatherwise_widget.xml"), resourceFiles["weatherwise_widget.xml"]);
    fs.writeFileSync(path.join(resourceRoot, "layout", "weatherwise_widget.xml"), resourceFiles["weatherwise_widget.xml.layout"]);
    fs.writeFileSync(path.join(resourceRoot, "drawable", "weatherwise_widget_background.xml"), resourceFiles["weatherwise_widget_background.xml"]);
    return androidConfig;
  }]);
};
