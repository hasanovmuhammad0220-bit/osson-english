using System.IO;
using System.Linq;
using TMPro;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;
using UnityEngine.TextCore.LowLevel;

/// <summary>Sahna, shrift va sozlamalarni yaratadi, Web build qiladi. Menyu: Osson English.</summary>
public static class Setup
{
    const string ScenePath = "Assets/Scenes/Game.unity", FontPath = "Assets/Fonts/OssonFont.asset";

    [MenuItem("Osson English/1. Sahna va sozlamalarni yaratish")]
    public static void Create()
    {
        var font = MakeFont();
        MakeScene(font);
        Settings();
        AssetDatabase.SaveAssets();
        Debug.Log("OSSON: setup done");
    }

    static TMP_FontAsset MakeFont()
    {
        var ttf = AssetDatabase.LoadAssetAtPath<Font>("Assets/TextMesh Pro/Fonts/LiberationSans.ttf");
        var font = TMP_FontAsset.CreateFontAsset(ttf, 72, 8, GlyphRenderMode.SDFAA, 1024, 1024, AtlasPopulationMode.Dynamic, false);
        var chars = new string(Enumerable.Range(32, 95).Select(i => (char)i).ToArray()) + "\u00A0\u2018\u2019\u02BB\u02BC\u201C\u201D\u2013\u2014\u2026\u00D7";
        if (!font.TryAddCharacters(chars, out string missing)) Debug.LogWarning("OSSON: shriftda yo'q belgilar: " + missing);
        font.atlasPopulationMode = AtlasPopulationMode.Static;
        Directory.CreateDirectory("Assets/Fonts");
        AssetDatabase.DeleteAsset(FontPath);
        font.name = "OssonFont";
        AssetDatabase.CreateAsset(font, FontPath);
        font.atlasTextures[0].name = "OssonFont Atlas";
        font.material.name = "OssonFont Material";
        AssetDatabase.AddObjectToAsset(font.atlasTextures[0], font);
        AssetDatabase.AddObjectToAsset(font.material, font);

        var settings = new SerializedObject(AssetDatabase.LoadAssetAtPath<TMP_Settings>("Assets/TextMesh Pro/Resources/TMP Settings.asset"));
        settings.FindProperty("m_defaultFontAsset").objectReferenceValue = font;
        settings.FindProperty("m_defaultSpriteAsset").objectReferenceValue = null;
        settings.FindProperty("m_fallbackFontAssets").ClearArray();
        settings.ApplyModifiedPropertiesWithoutUndo();
        AssetDatabase.SaveAssets();
        return font;
    }

    static void MakeScene(TMP_FontAsset font)
    {
        var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

        var sun = new GameObject("Quyosh").AddComponent<Light>();
        sun.type = LightType.Directional;
        sun.color = new Color(1f, 0.93f, 0.80f);
        sun.intensity = 0.95f;
        sun.shadows = LightShadows.Soft;
        sun.shadowStrength = 0.75f;
        sun.transform.rotation = Quaternion.Euler(52, 28, 0);

        var cam = new GameObject("Kamera").AddComponent<Camera>();
        cam.tag = "MainCamera";
        cam.clearFlags = CameraClearFlags.Skybox;
        cam.nearClipPlane = 1;
        cam.farClipPlane = 140;
        cam.allowHDR = false;
        cam.gameObject.AddComponent<AudioListener>();
        var data = cam.gameObject.AddComponent<UniversalAdditionalCameraData>();
        data.renderPostProcessing = false;
        data.renderShadows = true;

        Directory.CreateDirectory("Assets/Materials");
        var sky = new Material(Shader.Find("Osson/Sky"));
        AssetDatabase.DeleteAsset("Assets/Materials/Osmon.mat");
        AssetDatabase.CreateAsset(sky, "Assets/Materials/Osmon.mat");
        RenderSettings.skybox = sky;
        RenderSettings.sun = sun;
        RenderSettings.ambientMode = AmbientMode.Flat;
        RenderSettings.defaultReflectionMode = DefaultReflectionMode.Custom;
        RenderSettings.fog = false;

        var game = new SerializedObject(new GameObject("Game").AddComponent<Game>());
        void Set(string f, Object o)
        {
            if (o == null) throw new System.Exception("OSSON: topilmadi: " + f);
            game.FindProperty(f).objectReferenceValue = o;
        }
        Set("softShader", Shader.Find("Osson/Soft"));
        Set("bubbleShader", Shader.Find("Osson/Bubble"));
        Set("pictureShader", Shader.Find("Osson/Picture"));
        Set("particleShader", Shader.Find("Osson/Particle"));
        Set("font", font);
        Set("cam", cam);
        game.ApplyModifiedPropertiesWithoutUndo();

        Directory.CreateDirectory("Assets/Scenes");
        EditorSceneManager.SaveScene(scene, ScenePath);
        EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(ScenePath, true) };
    }

    static void Settings()
    {
        var web = NamedBuildTarget.WebGL;
        PlayerSettings.companyName = "Osson English";
        PlayerSettings.productName = "Tushadigan so'zlar";
        PlayerSettings.bundleVersion = "1.0";
        PlayerSettings.SplashScreen.show = false;
        PlayerSettings.SplashScreen.showUnityLogo = false;
        PlayerSettings.runInBackground = false;
        PlayerSettings.colorSpace = ColorSpace.Linear;
        PlayerSettings.stripEngineCode = true;
        PlayerSettings.stripUnusedMeshComponents = false; // meshlar kodda yasaladi
        PlayerSettings.SetManagedStrippingLevel(web, ManagedStrippingLevel.High);
        PlayerSettings.SetIl2CppCodeGeneration(web, Il2CppCodeGeneration.OptimizeSize);
        PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.WebGL, false);
        PlayerSettings.SetGraphicsAPIs(BuildTarget.WebGL, new[] { GraphicsDeviceType.OpenGLES3 });
        PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Disabled;
        PlayerSettings.WebGL.decompressionFallback = false;
        PlayerSettings.WebGL.nameFilesAsHashes = false;
        PlayerSettings.WebGL.exceptionSupport = WebGLExceptionSupport.ExplicitlyThrownExceptionsOnly;
        PlayerSettings.WebGL.debugSymbolMode = WebGLDebugSymbolMode.Off;
        PlayerSettings.WebGL.dataCaching = false; // brauzerning o'z keshi yetarli
        UnityEditor.WebGL.UserBuildSettings.codeOptimization = UnityEditor.WebGL.WasmCodeOptimization.DiskSize;
    }

    [MenuItem("Osson English/2. Web build (public/game/Build)")]
    public static void Build()
    {
        Settings();
        AssetDatabase.SaveAssets();
        const string outDir = "Builds/game";
        var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
        {
            scenes = new[] { ScenePath },
            target = BuildTarget.WebGL,
            locationPathName = outDir,
            options = BuildOptions.None,
        });
        if (report.summary.result != BuildResult.Succeeded) throw new System.Exception("OSSON: build failed, errors: " + report.summary.totalErrors);
        var to = Path.GetFullPath(Application.dataPath + "/../../public/game/Build");
        Directory.CreateDirectory(to);
        foreach (var f in new[] { "game.loader.js", "game.data", "game.framework.js", "game.wasm" })
        {
            File.Copy(Path.Combine(outDir, "Build", f), Path.Combine(to, f), true);
            Debug.Log("OSSON: " + f + " " + new FileInfo(Path.Combine(to, f)).Length);
        }
        Debug.Log("OSSON: build done");
    }
}
