using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using TMPro;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

/// <summary>Modellar ko'rgazmasi: har guruh nomlari bilan bitta rasmda. Rasmi bor, modeli yo'q so'zlarni ham aytadi.</summary>
public static class Sheets
{
    [MenuItem("Osson English/5. Modellar ko'rgazmasi")]
    public static void Run()
    {
        EditorSceneManager.OpenScene("Assets/Scenes/Game.unity");
        foreach (var r in UnityEngine.Object.FindObjectsByType<Canvas>(FindObjectsInactive.Include)) r.gameObject.SetActive(false);
        var dir = "screenshots/modellar";
        Directory.CreateDirectory(dir);
        var font = AssetDatabase.LoadAssetAtPath<TMP_FontAsset>("Assets/Fonts/OssonFont.asset");
        var mat = new Material(Shader.Find("Osson/Soft"));
        mat.SetFloat("_Gloss", 0.55f); mat.SetFloat("_Rim", 0.38f); mat.SetFloat("_Haze", 0); mat.SetFloat("_Glow", 0.06f); mat.SetFloat("_Receive", 0.25f);
        var want = Environment.GetEnvironmentVariable("OSSON_SHEET") ?? "";
        var only = Environment.GetEnvironmentVariable("OSSON_NAMES") ?? "";
        const int per = 28;
        var jobs = new List<(string file, List<string> names)>();
        if (only != "") jobs.Add(("sinov", only.Split(',').ToList()));
        else
            for (int g = 1; g <= 9; g++)
            {
                if (want != "" && !want.Split(',').Contains(g.ToString())) continue;
                var all = Models.GroupNames(g).ToList();
                for (int i = 0; i * per < all.Count; i++) jobs.Add(($"guruh-{g}-{(char)('a' + i)}", all.Skip(i * per).Take(per).ToList()));
            }
        foreach (var (file, names) in jobs) Sheet(dir + "/" + file + ".png", names, font, mat);
        Check();
        Debug.Log("OSSON: sheets done");
        if (Application.isBatchMode) EditorApplication.Exit(0);
    }

    static void Check()
    {
        var img = Path.GetFullPath(Application.dataPath + "/../../public/game/img");
        var none = Directory.GetFiles(img, "*.png").Select(Path.GetFileNameWithoutExtension).Where(n => !Models.Has(n)).OrderBy(n => n).ToList();
        Debug.Log($"OSSON: modellar {Models.Names.Count()}, modelsiz {none.Count}: {string.Join(" ", none)}");
        int max = 0, sum = 0, count = 0; string big = "";
        foreach (var n in Models.Names)
        {
            var mesh = Models.Get(n);
            int t = (int)(mesh.GetIndexCount(0) / 3);
            sum += t; count++;
            if (t > max) { max = t; big = n; }
            if (t > 14000) Debug.Log($"OSSON: og'ir model {n} {t}");
            if (mesh.vertexCount > 65000) Debug.LogError("OSSON FAIL: juda ko'p nuqta " + n);
        }
        Debug.Log($"OSSON: uchburchak o'rtacha {sum / Mathf.Max(1, count)}, eng ko'p {big} {max}");
    }

    static void Sheet(string path, List<string> names, TMP_FontAsset font, Material mat)
    {
        const int cols = 7, cell = 250;
        int rows = Mathf.CeilToInt(names.Count / (float)cols);
        const float w = 2.15f, h = 2.35f;
        var root = new GameObject("Ko'rgazma").transform;
        root.position = new Vector3(500, 0, 0);
        for (int i = 0; i < names.Count; i++)
        {
            var at = new Vector3((i % cols - (cols - 1) * 0.5f) * w, ((rows - 1) * 0.5f - i / cols) * h, 0);
            var mesh = Models.Get(names[i]);
            if (mesh != null)
            {
                var go = new GameObject(names[i]);
                go.transform.SetParent(root, false);
                go.transform.localPosition = at + Vector3.up * 0.15f;
                go.transform.localRotation = Quaternion.Euler(0, i % 2 == 0 ? 16 : -16, 0);
                go.AddComponent<MeshFilter>().sharedMesh = mesh;
                go.AddComponent<MeshRenderer>().sharedMaterial = mat;
            }
            var t = new GameObject("nom").AddComponent<TextMeshPro>();
            t.transform.SetParent(root, false);
            t.transform.localPosition = at + new Vector3(0, -1.0f, 0);
            t.font = font; t.text = names[i]; t.fontSize = 2; t.color = World.Hex("16264A"); t.alignment = TextAlignmentOptions.Center;
            t.rectTransform.sizeDelta = new Vector2(2.1f, 0.4f); t.enableAutoSizing = true; t.fontSizeMin = 0.8f; t.fontSizeMax = 2;
            t.ForceMeshUpdate();
        }
        var cam = new GameObject("Kamera").AddComponent<Camera>();
        cam.transform.position = root.position + Vector3.back * 60;
        cam.orthographic = false;
        cam.fieldOfView = 2 * Mathf.Atan(rows * h * 0.5f / 60) * Mathf.Rad2Deg;
        cam.clearFlags = CameraClearFlags.SolidColor;
        cam.backgroundColor = World.Hex("CFE6FF");
        cam.nearClipPlane = 1; cam.farClipPlane = 100;
        int pw = cols * cell, ph = Mathf.RoundToInt(rows * cell * h / w);
        cam.aspect = pw / (float)ph;
        var rt = new RenderTexture(pw, ph, 24, RenderTextureFormat.ARGB32, RenderTextureReadWrite.sRGB) { antiAliasing = 4 };
        cam.targetTexture = rt;
        cam.Render();
        RenderTexture.active = rt;
        var tex = new Texture2D(pw, ph, TextureFormat.RGB24, false);
        tex.ReadPixels(new Rect(0, 0, pw, ph), 0, 0);
        RenderTexture.active = null;
        File.WriteAllBytes(path, tex.EncodeToPNG());
        cam.targetTexture = null;
        UnityEngine.Object.DestroyImmediate(cam.gameObject);
        UnityEngine.Object.DestroyImmediate(root.gameObject);
        Debug.Log("OSSON: sheet " + path);
    }
}
