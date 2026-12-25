using System.Collections;
using System.Collections.Generic;
using TMPro;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.Rendering.Universal;
using UnityEngine.Scripting;

/// <summary>
/// "Tushadigan so'zlar" o'yini. Pastda inglizcha so'z turadi, tepadan 4 ta buyum tushadi, to'g'risini bosish kerak.
/// Sayt so'zlarni LoadWords(json) orqali beradi (src/web/unity.ts), shuning uchun obyekt nomi "Game" bo'lishi shart.
/// </summary>
public class Game : MonoBehaviour
{
    [SerializeField] Shader softShader, bubbleShader, pictureShader, particleShader, glowShader, waterShader, cloudShader;
    [SerializeField] TMP_FontAsset font;
    [SerializeField] Camera cam;

    static readonly Color[] Tints = { World.Hex("FF7A66"), World.Hex("FFB930"), World.Hex("2FC6B5"), World.Hex("9B7BFF"), World.Hex("4C9BFF"), World.Hex("FF7FB8") };

    enum Phase { Waiting, Menu, Playing, Answered, Over }

    Phase phase = Phase.Waiting;
    World world;
    Hud hud;
    Sfx sfx;
    ParticleSystem sparks;
    readonly ImageStore images = new ImageStore();
    readonly FallingItem[] items = new FallingItem[RoundPicker.Options];
    RoundPicker picker;
    Round round, upcoming;
    int lives, score, streak, found, played;
    Vector2Int screen;
    Coroutine flow;

    // Sinov (Assets/Editor/PlayCheck.cs) uchun o'qiladigan holat
    public int Lives => lives;
    public int Score => score;
    public bool Playing => phase == Phase.Playing;
    public bool IsOver => phase == Phase.Over;
    public Round Current => round;
    public IReadOnlyList<FallingItem> Items => items;

    void Awake()
    {
        Application.targetFrameRate = -1; // brauzer o'zi 60 kadrga moslaydi
#if UNITY_WEBGL && !UNITY_EDITOR
        WebGLInput.captureAllKeyboardInput = false; // sahifadagi tugmalar klaviaturada ishlayversin
#endif
        world = new GameObject("Manzara").AddComponent<World>();
        world.Create(softShader, glowShader, waterShader, cloudShader, particleShader, cam);
        sfx = gameObject.AddComponent<Sfx>();
        hud = new GameObject("Ekran").AddComponent<Hud>();
        hud.Create(font, m => sfx.Muted = m, sfx.Muted);
        hud.ShowGame(false);
        for (int i = 0; i < items.Length; i++) items[i] = FallingItem.Create(transform, softShader, bubbleShader, pictureShader, glowShader, font);
        sparks = MakeSparks();
        Fit();
        hud.ShowPanel("Tushadigan so'zlar", "So'zlar yuklanmoqda...", "", "", null);
    }

    void Start()
    {
#if UNITY_EDITOR
        if (picker == null) LoadWords(RoundPicker.Sample);
#endif
    }

    /// <summary>Saytdan keladi: {"words":[{"en":"book","uz":"kitob","image":"open_book"}]}</summary>
    [Preserve]
    public void LoadWords(string json)
    {
        var list = JsonUtility.FromJson<WordList>(json);
        picker = new RoundPicker(list?.words ?? new GameWord[0], System.Environment.TickCount);
        upcoming = picker.Next();
        if (flow != null) StopCoroutine(flow);
        foreach (var i in items) i.Hide();
        hud.ShowGame(false);
        phase = Phase.Menu;
        if (upcoming == null)
        {
            hud.ShowPanel("Tushadigan so'zlar", "O'yin uchun so'zlar hali yetarli emas. Avval darslardan bir nechtasini o'ting.", "", "", null);
            return;
        }
        StartCoroutine(images.Load(upcoming.options));
        hud.ShowPanel("Tushadigan so'zlar", "Pastda inglizcha so'z chiqadi. Tepadan tushayotgan 4 ta buyumdan to'g'risini bosing.", "", "Boshlash", Begin);
    }

    public void Begin()
    {
        sfx.Click();
        hud.HidePanel();
        hud.ShowGame(true);
        lives = 3;
        score = streak = found = played = 0;
        hud.SetLives(lives);
        hud.SetScore(0, true);
        hud.SetStreak(0);
        phase = Phase.Answered;
        flow = StartCoroutine(NextRound(0.25f));
    }

    IEnumerator NextRound(float wait)
    {
        yield return new WaitForSeconds(wait);
        foreach (var i in items) i.Leave();
        round = upcoming ?? picker.Next();
        upcoming = null;
        yield return images.Load(round.options);

        foreach (var i in items) i.Hide();
        hud.SetWord(round.target.en);
        var v = world.View;
        float halfW = Mathf.Min(v.width * 0.5f, 6.6f), edge = halfW - FallingItem.Radius - (world.Portrait ? 0.20f : 0.14f);
        float top = v.yMax + FallingItem.Radius + 0.25f;
        float gap = world.Portrait ? 3.15f : 0;
        // Telefonda 4 ta buyum ikki qator bo'lib tushadi, shunda har biri katta ko'rinadi
        bool leftFirst = Random.value < 0.5f;
        float travel = top + (world.Portrait ? 0 : 0.6f) - LimitY;
        float seconds = Mathf.Max(world.Portrait ? 5.2f : 4.2f, (world.Portrait ? 10.5f : 9f) * Mathf.Pow(0.965f, played));
        int color = Random.Range(0, Tints.Length);
        for (int n = 0; n < items.Length; n++)
        {
            float x = Mathf.Lerp(-edge, edge, n / 3f);
            float up = world.Portrait ? ((n % 2 == 0) == leftFirst ? 0 : gap) : Random.Range(0f, 1.3f);
            var w = round.options[n];
            items[n].Drop(w, images.Get(w.image), Tints[(color + n) % Tints.Length], new Vector3(x, top + up, 0), travel / seconds);
        }
        played++;
        phase = Phase.Playing;

        // Keyingi raund rasmlari oldindan yuklanadi, kutish bo'lmaydi
        upcoming = picker.Next();
        yield return images.Load(upcoming.options);
    }

    /// <summary>To'g'ri buyum shu balandlikdan pastga tushsa, jon ketadi (so'z yozilgan karta ustidan sal yuqori).</summary>
    float LimitY => world.OnPlane(new Vector2(0.5f, world.Portrait ? 0.26f : 0.33f)).y + 0.6f;

    void Update()
    {
        if (screen.x != cam.pixelWidth || screen.y != cam.pixelHeight) Fit();
#if !UNITY_EDITOR
        WatchSpeed();
#endif
        if (phase != Phase.Playing) return;

        var hover = Pick(Input.mousePosition);
        foreach (var i in items) i.SetHover(i == hover && Input.mousePresent && Input.touchCount == 0);
        if (Input.GetMouseButtonDown(0) && hover != null && !OverButton()) { Tap(hover); return; }

        foreach (var i in items)
        {
            if (i.State != FallingItem.Mode.Falling || i.Center.y > LimitY) continue;
            if (i.Word == round.target) { Miss(null); return; }
            i.Leave();
        }
    }

    static bool OverButton()
    {
        var es = EventSystem.current;
        return es != null && (Input.touchCount > 0 ? es.IsPointerOverGameObject(Input.GetTouch(0).fingerId) : es.IsPointerOverGameObject());
    }

    FallingItem Pick(Vector3 mouse)
    {
        var p = world.OnPlane(new Vector2(mouse.x / Screen.width, mouse.y / Screen.height));
        FallingItem bestItem = null;
        float bestDistance = 1;
        foreach (var i in items)
        {
            if (i.State != FallingItem.Mode.Falling) continue;
            float d = i.HitDistance(p);
            if (d < bestDistance) { bestDistance = d; bestItem = i; }
        }
        return bestItem;
    }

    public void Tap(FallingItem item)
    {
        if (phase != Phase.Playing) return;
        if (item.Word != round.target) { Miss(item); return; }

        phase = Phase.Answered;
        streak++;
        found++;
        int gain = 10 + Mathf.Min(streak - 1, 5) * 2;
        score += gain;
        hud.SetScore(score);
        hud.SetStreak(streak);
        hud.Toast(true, "To'g'ri! +" + gain, "", 0.75f);
        sfx.Good(streak);
        Burst(item.Center, item.TintColor, 46);
        item.Pop();
        foreach (var i in items) if (i != item) i.Leave();
        flow = StartCoroutine(NextRound(0.85f));
    }

    /// <summary>Noto'g'ri bosildi yoki to'g'ri buyum tushib ketdi: jon kamayadi va to'g'ri javob ko'rsatiladi.</summary>
    void Miss(FallingItem tapped)
    {
        phase = Phase.Answered;
        lives--;
        streak = 0;
        picker.Repeat(round.target);
        hud.SetLives(lives);
        hud.SetStreak(0);
        hud.Toast(false, tapped != null ? "Noto'g'ri!" : "Ulgurmadingiz!", round.target.en + " — " + round.target.uz, 2.0f);
        sfx.Bad();
        world.Shake(0.28f);
        foreach (var i in items)
        {
            if (i.Word == round.target && i.State != FallingItem.Mode.Hidden)
            {
                var v = world.View;
                float x = Mathf.Clamp(i.Center.x, -v.width * 0.5f + 1.5f, v.width * 0.5f - 1.5f);
                float y = Mathf.Clamp(i.Center.y, LimitY + 0.9f, v.yMax - (world.Portrait ? 5.4f : 3.6f));
                i.Reveal(new Vector3(x, y, -0.8f));
            }
            else if (i == tapped) i.MarkWrong();
            else i.Leave();
        }
        flow = StartCoroutine(lives > 0 ? NextRound(2.1f) : Finish());
    }

    IEnumerator Finish()
    {
        yield return new WaitForSeconds(2.2f);
        phase = Phase.Over;
        foreach (var i in items) i.Leave();
        int record = PlayerPrefs.GetInt("best", 0);
        bool isNew = score > record;
        if (isNew) { PlayerPrefs.SetInt("best", score); PlayerPrefs.Save(); }
        hud.ShowGame(false);
        sfx.Over();
        hud.ShowPanel("O'yin tugadi", "Ball: <b><color=#2563EB>" + score + "</color></b>\nTopilgan so'zlar: <b><color=#16264A>" + found + "</color></b>",
            isNew ? "Yangi rekord!" : "Eng yaxshi natija: " + record, "Qayta o'ynash", Begin);
        if (isNew)
            for (int n = 0; n < 5; n++)
            {
                Burst(new Vector3(Random.Range(-0.4f, 0.4f) * world.View.width, Mathf.Lerp(world.View.yMin, world.View.yMax, Random.Range(0.5f, 0.85f)), 0), Tints[n], 40);
                yield return new WaitForSeconds(0.25f);
            }
    }

    void Fit()
    {
        screen = new Vector2Int(cam.pixelWidth, cam.pixelHeight);
        world.Fit();
        hud.Fit(world.Portrait);
#if !UNITY_EDITOR
        ApplyQuality();
#endif
    }

    // ---- Tezlik: kuchsiz telefonda bezaklar o'zi kamayadi ----

    int quality; // 0 — to'liq, 1 — nur effektlari o'chiq, 2 — soyalar ham o'chiq va tasvir yengilroq
    float slowTime;

    void WatchSpeed()
    {
        if (quality >= 2 || Time.timeSinceLevelLoad < 3) return;
        float dt = Time.unscaledDeltaTime;
        if (dt > 0.5f) return; // sahifa fonda turgan edi
        slowTime = dt > 1 / 32f ? slowTime + dt : Mathf.Max(0, slowTime - dt * 0.5f);
        if (slowTime < 2) return;
        slowTime = 0;
        quality++;
        ApplyQuality();
    }

    void ApplyQuality()
    {
        // Juda aniq (retina) ekranlarda telefon qizib ketmasin
        float limit = quality == 0 ? 1600 : quality == 1 ? 1300 : 960;
        if (UniversalRenderPipeline.asset != null) UniversalRenderPipeline.asset.renderScale = Mathf.Clamp(limit / Mathf.Max(Screen.width, Screen.height), 0.45f, 1f);
        var data = cam.GetUniversalAdditionalCameraData();
        data.renderPostProcessing = quality == 0;
        data.renderShadows = quality < 2;
    }

    // ---- Zarrachalar ----

    ParticleSystem MakeSparks()
    {
        var go = new GameObject("Uchqunlar");
        var ps = go.AddComponent<ParticleSystem>();
        ps.Stop(true, ParticleSystemStopBehavior.StopEmittingAndClear);
        var main = ps.main;
        main.playOnAwake = false;
        main.loop = false;
        main.simulationSpace = ParticleSystemSimulationSpace.World;
        main.gravityModifier = 0;
        main.maxParticles = 400;
        var emission = ps.emission;
        emission.enabled = false;
        var shape = ps.shape;
        shape.enabled = false;
        var force = ps.forceOverLifetime;
        force.enabled = true;
        force.space = ParticleSystemSimulationSpace.World;
        force.y = -9;
        var size = ps.sizeOverLifetime;
        size.enabled = true;
        size.size = new ParticleSystem.MinMaxCurve(1, new AnimationCurve(new Keyframe(0, 0.6f), new Keyframe(0.15f, 1), new Keyframe(1, 0)));
        var r = go.GetComponent<ParticleSystemRenderer>();
        r.sharedMaterial = new Material(particleShader);
        r.sortingOrder = 5;
        return ps;
    }

    void Burst(Vector3 at, Color tint, int count)
    {
        for (int i = 0; i < count; i++)
        {
            float a = Random.value * Mathf.PI * 2;
            var dir = new Vector3(Mathf.Cos(a), Mathf.Sin(a), -0.2f);
            sparks.Emit(new ParticleSystem.EmitParams
            {
                position = at + dir * (FallingItem.Radius * Random.Range(0.5f, 0.95f)),
                velocity = dir * Random.Range(1.5f, 6.5f) + Vector3.up * 2.2f,
                startSize = Random.Range(0.10f, 0.32f),
                startLifetime = Random.Range(0.55f, 1.15f),
                startColor = i % 3 == 0 ? Color.white : i % 3 == 1 ? tint : Tints[Random.Range(0, Tints.Length)],
            }, 1);
        }
    }
}
