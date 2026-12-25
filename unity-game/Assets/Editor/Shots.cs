using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

/// <summary>O'yinni o'ynatib, haqiqiy sahnadan skrinshotlar oladi: screenshots/ papkasiga, tik va yotiq ko'rinishda.</summary>
public static class Shots
{
    static readonly (string name, int w, int h)[] Sizes = { ("telefon", 1080, 1920), ("kompyuter", 1920, 1080) };
    static IEnumerator<bool> job;
    static double started;

    [MenuItem("Osson English/4. Skrinshotlar olish")]
    public static void Run()
    {
        EditorSceneManager.OpenScene("Assets/Scenes/Game.unity");
        started = EditorApplication.timeSinceStartup;
        job = Work().GetEnumerator();
        EditorApplication.update += Tick;
        EditorApplication.EnterPlaymode();
    }

    static void Tick()
    {
        if (EditorApplication.timeSinceStartup - started > 150) { Debug.LogError("OSSON FAIL: skrinshot vaqti tugadi"); Done(4); return; }
        if (!EditorApplication.isPlaying) return;
        try { if (!job.MoveNext()) { Debug.Log("OSSON: shots done"); Done(0); } }
        catch (System.Exception e) { Debug.LogError("OSSON FAIL: " + e); Done(5); }
    }

    static void Done(int code)
    {
        EditorApplication.update -= Tick;
        if (Application.isBatchMode) EditorApplication.Exit(code); else EditorApplication.ExitPlaymode();
    }

    static void Force(Game g, string target)
    {
        var words = JsonUtility.FromJson<WordList>(RoundPicker.Sample).words;
        GameWord W(string en) => words.First(w => w.en == en);
        var r = target == "book"
            ? new Round { target = W("book"), options = new List<GameWord> { W("door"), W("book"), W("chair"), W("apple") } }
            : new Round { target = W("ball"), options = new List<GameWord> { W("ball"), W("cat"), W("dog"), W("orange") } };
        typeof(Game).GetField("upcoming", BindingFlags.NonPublic | BindingFlags.Instance).SetValue(g, r);
    }

    static IEnumerable<bool> Work()
    {
        Directory.CreateDirectory("screenshots");
        bool quick = System.Environment.GetEnvironmentVariable("OSSON_QUICK") == "1"; // faqat o'yin paytidagi rasm
        PlayerPrefs.DeleteKey("best");
        Time.captureDeltaTime = 1 / 30f;
        while (Object.FindAnyObjectByType<Hud>() == null) yield return true;
        var g = Object.FindAnyObjectByType<Game>();
        var world = Object.FindAnyObjectByType<World>();
        var cam = Camera.main;
        var canvas = Object.FindAnyObjectByType<Hud>().GetComponent<Canvas>();
        canvas.renderMode = RenderMode.ScreenSpaceCamera; // overlay kamera suratiga tushmaydi
        canvas.worldCamera = cam;
        canvas.planeDistance = 1.5f;
        canvas.sortingOrder = 100;

        foreach (var (name, w, h) in Sizes)
        {
            var rt = new RenderTexture(w, h, 24, RenderTextureFormat.ARGB32, RenderTextureReadWrite.sRGB) { antiAliasing = 4 };
            cam.targetTexture = rt;
            foreach (var _ in Wait(0.8f)) yield return true;
            g.LoadWords(RoundPicker.Sample);
            foreach (var _ in Wait(1.0f)) yield return true;
            Save(cam, rt, name + "-1-boshlash");

            Force(g, "book");
            g.Begin();
            foreach (var _ in Round(g, world)) yield return true;
            Save(cam, rt, name + "-2-oyin");
            if (quick) continue;

            Force(g, "ball");
            g.Tap(g.Items.First(i => i.Word == g.Current.target));
            foreach (var _ in Wait(0.2f)) yield return true;
            Save(cam, rt, name + "-3-togri");

            foreach (var _ in Round(g, world)) yield return true;
            g.Tap(g.Items.First(i => i.Word.en == "dog"));
            foreach (var _ in Wait(0.6f)) yield return true;
            Save(cam, rt, name + "-4-notogri");

            while (!g.IsOver)
            {
                if (g.Playing) g.Tap(g.Items.First(i => i.Word != g.Current.target));
                yield return true;
            }
            foreach (var _ in Wait(0.9f)) yield return true;
            Save(cam, rt, name + "-5-tugash");
        }
    }

    static IEnumerable<bool> Wait(float seconds)
    {
        float until = Time.time + seconds;
        while (Time.time < until) yield return true;
    }

    static IEnumerable<bool> Round(Game g, World world)
    {
        while (!g.Playing) yield return true;
        while (g.Items.Max(i => i.Center.y) > world.View.yMax - (world.Portrait ? 2.6f : 2.9f)) yield return true;
    }

    static void Save(Camera cam, RenderTexture rt, string name)
    {
        Canvas.ForceUpdateCanvases();
        cam.Render();
        RenderTexture.active = rt;
        var tex = new Texture2D(rt.width, rt.height, TextureFormat.RGB24, false);
        tex.ReadPixels(new Rect(0, 0, rt.width, rt.height), 0, 0);
        RenderTexture.active = null;
        File.WriteAllBytes("screenshots/" + name + ".png", tex.EncodeToPNG());
        Object.DestroyImmediate(tex);
        Debug.Log("OSSON: shot " + name);
    }
}
