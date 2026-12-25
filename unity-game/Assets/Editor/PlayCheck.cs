using System.Collections.Generic;
using System.IO;
using System.Linq;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

/// <summary>O'yinni muharrirda avtomatik o'ynab tekshiradi: so'z tanlash qoidasi, to'g'ri va noto'g'ri javob, o'yin tugashi.</summary>
[InitializeOnLoad]
public static class PlayCheck
{
    const string Key = "OSSON_PLAYCHECK";
    static int step, right;
    static double started;
    static readonly List<string> errors = new List<string>();

    static PlayCheck()
    {
        if (SessionState.GetBool(Key, false)) Listen(); // kod qayta yuklansa ham sinov davom etadi
    }

    static void Listen()
    {
        started = EditorApplication.timeSinceStartup;
        step = right = 0;
        errors.Clear();
        Application.logMessageReceived += (m, s, t) => { if (t != LogType.Log && t != LogType.Warning && !s.Contains("UnityEditor.Search")) errors.Add(m + "\n" + s); };
        EditorApplication.update += Tick;
    }

    [MenuItem("Osson English/3. O'yinni tekshirish")]
    public static void Run()
    {
        Rounds();
        EditorSceneManager.OpenScene("Assets/Scenes/Game.unity");
        SessionState.SetBool(Key, true);
        Listen();
        EditorApplication.EnterPlaymode();
    }

    static void Check(bool ok, string what)
    {
        if (!ok) { Debug.LogError("OSSON FAIL: " + what); if (Application.isBatchMode) EditorApplication.Exit(3); throw new System.Exception(what); }
    }

    static void Rounds()
    {
        var file = System.Environment.GetEnvironmentVariable("OSSON_WORDS");
        var lists = new List<string> { RoundPicker.Sample };
        if (!string.IsNullOrEmpty(file)) lists.Add(File.ReadAllText(file));
        foreach (var json in lists)
        {
            var words = JsonUtility.FromJson<WordList>(json).words;
            var seen = new HashSet<string>();
            var p = new RoundPicker(words, 1);
            for (int i = 0; i < words.Length * 5; i++)
            {
                var r = p.Next();
                Check(r != null && r.options.Count == 4, "4 ta variant");
                Check(r.options.Count(o => o == r.target) == 1, "bitta to'g'ri javob");
                Check(r.options.Select(o => o.image).Distinct().Count() == 4, "4 xil rasm");
                Check(r.options.Select(o => o.uz.ToLower()).Distinct().Count() == 4, "4 xil o'zbekcha matn");
                if (i < words.Length) seen.Add(r.target.en);
            }
            Check(seen.Count == words.Length, "hamma so'z bir martadan so'raladi: " + seen.Count + "/" + words.Length);
            Debug.Log("OSSON: rounds ok, words " + words.Length);
        }
        Check(new RoundPicker(new GameWord[0], 1).Next() == null, "bo'sh ro'yxat");
        Check(new RoundPicker(JsonUtility.FromJson<WordList>(RoundPicker.Sample).words.Take(3), 1).Next() == null, "3 ta so'z yetmaydi");
    }

    static void Tick()
    {
        if (EditorApplication.timeSinceStartup - started > 100) { Debug.LogError("OSSON FAIL: vaqt tugadi, qadam " + step); Done(4); return; }
        if (!EditorApplication.isPlaying) return;
        var g = Object.FindAnyObjectByType<Game>();
        if (g == null) return;
        if (errors.Count > 0) { Debug.Log("OSSON FAIL: xatolar: " + errors[0]); Done(5); return; }
        if (step == 0) { if (Time.time < 0.7f) return; g.Begin(); step = 1; return; }
        if (step == 1 && g.Playing)
        {
            var target = g.Items.First(i => i.Word == g.Current.target);
            Check(g.Items.Count(i => i.gameObject.activeSelf) == 4, "4 ta buyum tushyapti");
            Check(g.Items.All(i => i.GetComponentsInChildren<MeshRenderer>().First(r => r.name == "Rasm").enabled || Models.Get(i.Word.image) != null), "har buyumning modeli yoki rasmi bor");
            int before = g.Score;
            g.Tap(target);
            Check(g.Score > before && g.Lives == 3, "to'g'ri javob ball beradi");
            if (++right == 3) step = 2;
            return;
        }
        if (step == 2 && g.Playing)
        {
            int score = g.Score, lives = g.Lives;
            g.Tap(g.Items.First(i => i.Word != g.Current.target));
            Check(g.Lives == lives - 1 && g.Score == score, "noto'g'ri javob jon oladi");
            if (g.Lives == 1) { step = 3; Time.timeScale = 4; }
            return;
        }
        if (step == 3 && g.IsOver) // oxirgi jon: hech narsa bosilmaydi, to'g'ri buyum tushib ketadi
        {
            Check(g.Lives == 0, "o'yin tugadi");
            g.Begin();
            Check(g.Lives == 3 && g.Score == 0, "qayta o'ynash");
            Debug.Log("OSSON: play check passed");
            Done(0);
        }
    }

    static void Done(int code)
    {
        SessionState.SetBool(Key, false);
        EditorApplication.update -= Tick;
        if (Application.isBatchMode) EditorApplication.Exit(code); else EditorApplication.ExitPlaymode();
    }
}
