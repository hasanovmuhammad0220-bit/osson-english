using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Networking;

/// <summary>3D modeli yo'q so'zlarning rasmini faqat kerak bo'lganda saytdan (/game/img/nom.png) oladi va eslab qoladi.</summary>
public class ImageStore
{
    readonly Dictionary<string, Texture2D> cache = new Dictionary<string, Texture2D>();

    static string Url(string name)
    {
#if UNITY_EDITOR
        return new Uri(System.IO.Path.GetFullPath(Application.dataPath + "/../../public/game/img/" + name + ".png")).AbsoluteUri;
#else
        var page = new Uri(Application.absoluteURL);
        return page.GetLeftPart(UriPartial.Authority) + "/game/img/" + UnityWebRequest.EscapeURL(name) + ".png";
#endif
    }

    public Texture2D Get(string name) => !string.IsNullOrEmpty(name) && cache.TryGetValue(name, out var t) ? t : null;

    /// <summary>Raunddagi hamma rasmni bir vaqtda yuklaydi. Rasm kelmasa ham o'yin davom etadi: o'zbekcha matn ko'rinadi.</summary>
    public IEnumerator Load(List<GameWord> words)
    {
        for (int attempt = 0; attempt < 2; attempt++)
        {
            var jobs = new List<(string name, UnityWebRequest req)>();
            foreach (var w in words)
            {
                if (string.IsNullOrEmpty(w.image) || cache.ContainsKey(w.image) || Models.Get(w.image) != null) continue;
                var req = UnityWebRequest.Get(Url(w.image));
                req.timeout = 8;
                req.SendWebRequest();
                jobs.Add((w.image, req));
            }
            if (jobs.Count == 0) yield break;
            foreach (var (name, req) in jobs)
            {
                while (!req.isDone) yield return null;
                if (req.result == UnityWebRequest.Result.Success && !cache.ContainsKey(name))
                {
                    var tex = new Texture2D(2, 2, TextureFormat.RGBA32, true) { name = name };
                    if (tex.LoadImage(req.downloadHandler.data, true))
                    {
                        tex.wrapMode = TextureWrapMode.Clamp;
                        tex.filterMode = FilterMode.Trilinear;
                        cache[name] = tex;
                    }
                }
                else if (req.responseCode == 404 || attempt == 1 && !cache.ContainsKey(name)) cache[name] = null; // saytda bunday rasm yo'q: matn ko'rsatiladi
                req.Dispose();
            }
        }
    }
}
