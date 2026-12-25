using System.Collections.Generic;
using UnityEngine;

/// <summary>3D shakllarni kod bilan yasaydi: tashqi model fayli kerak emas, o'yin yengil bo'ladi.</summary>
public class MeshMaker
{
    readonly List<Vector3> pos = new List<Vector3>();
    readonly List<Color> col = new List<Color>();
    readonly List<int> tri = new List<int>();
    readonly List<Vector3> nor = new List<Vector3>(); // nol bo'lsa, normalni Unity hisoblaydi
    Matrix4x4 place = Matrix4x4.identity;

    /// <summary>Keyingi shakllar shu joyga, shu burilishda qo'yiladi.</summary>
    public MeshMaker At(Vector3 p, Vector3 euler = default, float scale = 1)
    {
        place = Matrix4x4.TRS(p, Quaternion.Euler(euler), Vector3.one * scale);
        return this;
    }

    public MeshMaker At(Matrix4x4 m) { place = m; return this; }

    public Matrix4x4 Place { get => place; set => place = value; }
    public int Triangles => tri.Count / 3;

    /// <summary>Hamma shaklni markazga suradi va berilgan radiusli sharga sig'diradi.</summary>
    public MeshMaker Fit(float radius)
    {
        if (pos.Count == 0) return this;
        Vector3 lo = pos[0], hi = pos[0];
        foreach (var p in pos) { lo = Vector3.Min(lo, p); hi = Vector3.Max(hi, p); }
        var mid = (lo + hi) * 0.5f;
        float far = 0.001f;
        foreach (var p in pos) far = Mathf.Max(far, (p - mid).magnitude);
        float k = radius / far;
        for (int i = 0; i < pos.Count; i++) pos[i] = (pos[i] - mid) * k;
        return this;
    }

    static float Area(IList<Vector2> p)
    {
        float a = 0;
        for (int i = 0, j = p.Count - 1; i < p.Count; j = i++) a += p[j].x * p[i].y - p[i].x * p[j].y;
        return a * 0.5f;
    }

    /// <summary>Har qanday tekis chizma qalin va qirrasi yumaloq shaklga aylanadi; old tomoni -Z.</summary>
    public MeshMaker Extrude(List<Vector2> p, float depth, float bevel, Color c)
    {
        if (Area(p) < 0) p.Reverse();
        const int steps = 3;
        int ring = p.Count, start = pos.Count;
        float h = depth * 0.5f;
        bevel = Mathf.Min(bevel, h);
        var side = new Vector2[ring];
        var miter = new Vector2[ring];
        for (int i = 0; i < ring; i++)
        {
            Vector2 a = (p[i] - p[(i + ring - 1) % ring]).normalized, b = (p[(i + 1) % ring] - p[i]).normalized;
            var n = new Vector2(a.y + b.y, -a.x - b.x).normalized;
            side[i] = n;
            miter[i] = n / Mathf.Max(0.5f, Vector2.Dot(n, new Vector2(a.y, -a.x)));
        }
        for (int k = 0; k <= steps * 2 + 1; k++)
        {
            bool front = k <= steps;
            float t = Mathf.PI * 0.5f * (front ? k : k - 1) / steps;
            float inset = bevel * (1 - Mathf.Sin(t)), z = (front ? -h + bevel : h - bevel) - bevel * Mathf.Cos(t);
            for (int i = 0; i < ring; i++)
            {
                var q = p[i] - miter[i] * inset;
                Add(new Vector3(q.x, q.y, z), c, new Vector3(side[i].x * Mathf.Sin(t), side[i].y * Mathf.Sin(t), -Mathf.Cos(t)));
            }
        }
        for (int k = 0; k <= steps * 2; k++)
            for (int i = 0; i < ring; i++)
            {
                int n = (i + 1) % ring;
                Quad(start + k * ring + i, start + k * ring + n, start + (k + 1) * ring + n, start + (k + 1) * ring + i);
            }
        var ears = Ears(p);
        for (int f = 0; f < 2; f++)
        {
            int first = pos.Count;
            for (int i = 0; i < ring; i++) { var q = p[i] - miter[i] * bevel; Add(new Vector3(q.x, q.y, f == 0 ? -h : h), c, f == 0 ? Vector3.back : Vector3.forward); }
            for (int i = 0; i < ears.Count; i += 3)
            {
                tri.Add(first + ears[i]);
                tri.Add(first + ears[i + (f == 0 ? 2 : 1)]);
                tri.Add(first + ears[i + (f == 0 ? 1 : 2)]);
            }
        }
        return this;
    }

    static List<int> Ears(List<Vector2> p)
    {
        var left = new List<int>();
        for (int i = 0; i < p.Count; i++) left.Add(i);
        var res = new List<int>();
        float Cross(Vector2 a, Vector2 b, Vector2 c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
        while (left.Count > 3)
        {
            bool cut = false;
            for (int i = 0; i < left.Count && !cut; i++)
            {
                int ia = left[(i + left.Count - 1) % left.Count], ib = left[i], ic = left[(i + 1) % left.Count];
                if (Cross(p[ia], p[ib], p[ic]) <= 1e-7f) continue;
                bool ok = true;
                foreach (var j in left)
                    if (j != ia && j != ib && j != ic && Cross(p[ia], p[ib], p[j]) >= 0 && Cross(p[ib], p[ic], p[j]) >= 0 && Cross(p[ic], p[ia], p[j]) >= 0) { ok = false; break; }
                if (!ok) continue;
                res.Add(ia); res.Add(ib); res.Add(ic);
                left.RemoveAt(i);
                cut = true;
            }
            if (!cut) left.RemoveAt(0); // deyarli bir chiziqdagi nuqta
        }
        res.AddRange(left);
        return res;
    }

    /// <summary>Yostiqdek shishgan shakl (yurak, barg, gulbarg): chizma markazga qarab qavariq bo'ladi.</summary>
    public MeshMaker Puff(List<Vector2> p, float thick, Color c)
    {
        if (Area(p) < 0) p.Reverse();
        var mid = Vector2.zero;
        foreach (var q in p) mid += q / p.Count;
        const int steps = 7;
        int ring = p.Count, start = pos.Count;
        Add(new Vector3(mid.x, mid.y, -thick * 0.5f), c);
        for (int k = 1; k < steps * 2; k++)
        {
            float t = Mathf.PI * 0.5f * k / steps, r = Mathf.Sin(t);
            foreach (var q in p) { var o = mid + (q - mid) * r; Add(new Vector3(o.x, o.y, -Mathf.Cos(t) * thick * 0.5f), c); }
        }
        int end = Add(new Vector3(mid.x, mid.y, thick * 0.5f), c);
        for (int i = 0; i < ring; i++)
        {
            int n = (i + 1) % ring, last = start + 1 + (steps * 2 - 2) * ring;
            tri.Add(start); tri.Add(start + 1 + n); tri.Add(start + 1 + i);
            tri.Add(end); tri.Add(last + i); tri.Add(last + n);
            for (int k = 0; k < steps * 2 - 2; k++) Quad(start + 1 + k * ring + i, start + 1 + k * ring + n, start + 1 + (k + 1) * ring + n, start + 1 + (k + 1) * ring + i);
        }
        return this;
    }

    public Mesh Build(string name)
    {
        var m = new Mesh { name = name };
        m.SetVertices(pos);
        m.SetColors(col);
        m.SetTriangles(tri, 0);
        m.RecalculateNormals();
        var n = m.normals;
        for (int i = 0; i < n.Length; i++) if (nor[i] != Vector3.zero) n[i] = nor[i];
        m.normals = n;
        m.RecalculateBounds();
        return m;
    }

    int Add(Vector3 p, Color c, Vector3 normal = default)
    {
        pos.Add(place.MultiplyPoint3x4(p));
        nor.Add(normal == Vector3.zero ? normal : place.MultiplyVector(normal).normalized);
        col.Add(c.linear); // mesh ranglari avtomatik o'girilmaydi
        return pos.Count - 1;
    }

    void Quad(int a, int b, int c, int d)
    {
        tri.Add(a); tri.Add(b); tri.Add(c);
        tri.Add(a); tri.Add(c); tri.Add(d);
    }

    /// <summary>Aylanma shakl: profildagi har nuqta (radius, balandlik) o'q atrofida aylantiriladi.</summary>
    public MeshMaker Lathe(Vector3 at, Vector2[] profile, Color[] colors, int seg, float noise = 0, float seed = 0)
    {
        if (profile[profile.Length - 1].y > profile[0].y) // yuza tashqariga qarasin
        {
            profile = (Vector2[])profile.Clone();
            colors = (Color[])colors.Clone();
            System.Array.Reverse(profile);
            System.Array.Reverse(colors);
        }
        int start = pos.Count;
        for (int i = 0; i < profile.Length; i++)
            for (int s = 0; s < seg; s++)
            {
                var along = profile[Mathf.Min(i + 1, profile.Length - 1)] - profile[Mathf.Max(i - 1, 0)];
                float a = s * Mathf.PI * 2 / seg;
                var dir = new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a));
                float wob = 1 + noise * (Mathf.PerlinNoise(seed + dir.x * 1.3f + 5, seed + dir.z * 1.3f + 5) * 2 - 1)
                              + noise * 0.45f * (Mathf.PerlinNoise(seed + dir.x * 4 + 9, i * 0.7f + dir.z * 4 + 9) * 2 - 1);
                Add(at + dir * (profile[i].x * wob) + Vector3.up * profile[i].y, colors[i], noise > 0 ? Vector3.zero : dir * -along.y + Vector3.up * along.x);
            }
        for (int i = 0; i < profile.Length - 1; i++)
            for (int s = 0; s < seg; s++)
            {
                int n = (s + 1) % seg;
                Quad(start + i * seg + s, start + i * seg + n, start + (i + 1) * seg + n, start + (i + 1) * seg + s);
            }
        return this;
    }

    public MeshMaker Ball(Vector3 at, Vector3 size, Color c, int seg = 16)
    {
        int rings = Mathf.Max(6, seg / 2);
        int start = pos.Count;
        for (int r = 0; r <= rings; r++)
            for (int s = 0; s < seg; s++)
            {
                float v = Mathf.PI * r / rings, u = Mathf.PI * 2 * s / seg;
                var d = new Vector3(Mathf.Sin(v) * Mathf.Cos(u), Mathf.Cos(v), Mathf.Sin(v) * Mathf.Sin(u));
                Add(at + Vector3.Scale(d, size), c, new Vector3(d.x / size.x, d.y / size.y, d.z / size.z).normalized);
            }
        for (int r = 0; r < rings; r++)
            for (int s = 0; s < seg; s++)
            {
                int n = (s + 1) % seg;
                Quad(start + r * seg + s, start + r * seg + n, start + (r + 1) * seg + n, start + (r + 1) * seg + s);
            }
        return this;
    }

    public MeshMaker Torus(float radius, float tube, Color c, int seg = 48, int sides = 12)
    {
        int start = pos.Count;
        for (int s = 0; s < seg; s++)
            for (int k = 0; k < sides; k++)
            {
                float a = s * Mathf.PI * 2 / seg, b = k * Mathf.PI * 2 / sides;
                float r = radius + tube * Mathf.Cos(b);
                Add(new Vector3(r * Mathf.Cos(a), r * Mathf.Sin(a), tube * Mathf.Sin(b)), c);
            }
        for (int s = 0; s < seg; s++)
            for (int k = 0; k < sides; k++)
            {
                int s2 = (s + 1) % seg, k2 = (k + 1) % sides;
                Quad(start + s * sides + k, start + s2 * sides + k, start + s2 * sides + k2, start + s * sides + k2);
            }
        return this;
    }

    /// <summary>Burchaklari yumaloq, chetlari silliq taxtacha; old tomoni -Z ga (kameraga) qaragan.</summary>
    public MeshMaker Plate(float w, float h, float depth, float corner, Color c)
    {
        const int arc = 8, bevel = 5;
        float b = depth * 0.5f;
        corner = Mathf.Min(corner, Mathf.Min(w, h) * 0.5f);
        int ring = (arc + 1) * 4, start = pos.Count;
        for (int k = 0; k <= bevel; k++)
        {
            float t = Mathf.PI * k / bevel;              // old tomondan orqaga yarim aylana
            float inset = b * (1 - Mathf.Sin(t)), z = -b * Mathf.Cos(t);
            for (int q = 0; q < 4; q++)
            {
                float sx = q == 0 || q == 3 ? 1 : -1, sy = q < 2 ? 1 : -1;
                var o = new Vector3(sx * (w * 0.5f - corner), sy * (h * 0.5f - corner), z);
                for (int i = 0; i <= arc; i++)
                {
                    float a = (q + (float)i / arc) * Mathf.PI * 0.5f;
                    float r = Mathf.Max(0.001f, corner - inset);
                    Add(o + new Vector3(Mathf.Cos(a) * r, Mathf.Sin(a) * r, 0), c);
                }
            }
        }
        for (int k = 0; k < bevel; k++)
            for (int i = 0; i < ring; i++)
            {
                int n = (i + 1) % ring;
                Quad(start + k * ring + i, start + k * ring + n, start + (k + 1) * ring + n, start + (k + 1) * ring + i);
            }
        Cap(start, ring, new Vector3(0, 0, -b), c, false);
        Cap(start + bevel * ring, ring, new Vector3(0, 0, b), c, true);
        return this;
    }

    void Cap(int ringStart, int ring, Vector3 center, Color c, bool flip)
    {
        int first = pos.Count; // alohida cho'qqilar: old yuza tekis yoritilsin
        for (int i = 0; i < ring; i++) { pos.Add(pos[ringStart + i]); nor.Add(Vector3.zero); col.Add(c.linear); }
        int mid = Add(center, c);
        for (int i = 0; i < ring; i++)
        {
            int n = (i + 1) % ring;
            tri.Add(mid);
            tri.Add(flip ? first + i : first + n);
            tri.Add(flip ? first + n : first + i);
        }
    }

    public MeshMaker Box(Vector3 at, Vector3 size, Color c, float yaw = 0)
    {
        var q = Quaternion.Euler(0, yaw, 0);
        var n = new[] { Vector3.up, Vector3.down, Vector3.left, Vector3.right, Vector3.forward, Vector3.back };
        foreach (var d in n)
        {
            var u = Mathf.Abs(d.y) > 0.5f ? Vector3.right : Vector3.up;
            var v = Vector3.Cross(d, u);
            int a = Add(at + q * Vector3.Scale((d + u + v) * 0.5f, size), c);
            int b = Add(at + q * Vector3.Scale((d + u - v) * 0.5f, size), c);
            int e = Add(at + q * Vector3.Scale((d - u - v) * 0.5f, size), c);
            int f = Add(at + q * Vector3.Scale((d - u + v) * 0.5f, size), c);
            Quad(a, f, e, b);
        }
        return this;
    }

    /// <summary>Hamma qirrasi yumaloq quti: o'yinchoqdek yumshoq ko'rinadi.</summary>
    public MeshMaker Soft(Vector3 at, Vector3 size, float r, Color c, int seg = 4)
    {
        var h = size * 0.5f;
        r = Mathf.Min(r, Mathf.Min(h.x, Mathf.Min(h.y, h.z)) * 0.999f);
        var inner = h - Vector3.one * r;
        int side = (seg + 1) * 2;
        for (int f = 0; f < 6; f++)
        {
            int ax = f / 2, au = (ax + 1) % 3, av = (ax + 2) % 3;
            float sign = f % 2 == 0 ? 1 : -1;
            int start = pos.Count;
            for (int i = 0; i < side; i++)
                for (int j = 0; j < side; j++)
                {
                    float U(int k, int axis)
                    {
                        bool low = k <= seg;
                        float t = low ? 1 - (float)k / seg : (float)(k - seg - 1) / seg;
                        return (low ? -1 : 1) * (inner[axis] + r * Mathf.Tan(t * Mathf.PI * 0.25f));
                    }
                    var p = Vector3.zero;
                    p[ax] = sign * h[ax];
                    p[au] = U(i, au);
                    p[av] = U(j, av);
                    var q = new Vector3(Mathf.Clamp(p.x, -inner.x, inner.x), Mathf.Clamp(p.y, -inner.y, inner.y), Mathf.Clamp(p.z, -inner.z, inner.z));
                    var n = (p - q).normalized;
                    Add(at + q + n * r, c, n);
                }
            for (int i = 0; i < side - 1; i++)
                for (int j = 0; j < side - 1; j++)
                {
                    int a = start + i * side + j, b = a + side;
                    if (sign > 0) Quad(a, b, b + 1, a + 1); else Quad(a, a + 1, b + 1, b);
                }
        }
        return this;
    }

    /// <summary>Nuqtalar bo'ylab egilgan silliq trubka (dasta, dum, novda); uchlari yumaloq.</summary>
    public MeshMaker Tube(Vector3[] path, float r0, float r1, Color c, int sides = 10, int smooth = 6)
    {
        var pts = new List<Vector3>();
        for (int i = 0; i < path.Length - 1; i++)
            for (int k = 0; k < smooth; k++)
            {
                float t = (float)k / smooth;
                Vector3 a = path[Mathf.Max(i - 1, 0)], b = path[i], d = path[i + 1], e = path[Mathf.Min(i + 2, path.Length - 1)];
                pts.Add(0.5f * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t));
            }
        pts.Add(path[path.Length - 1]);
        int start = pos.Count;
        var side = Vector3.zero;
        for (int i = 0; i < pts.Count; i++)
        {
            var dir = (pts[Mathf.Min(i + 1, pts.Count - 1)] - pts[Mathf.Max(i - 1, 0)]).normalized;
            if (i == 0) side = Vector3.Cross(dir, Mathf.Abs(dir.y) > 0.9f ? Vector3.right : Vector3.up).normalized;
            side = (side - dir * Vector3.Dot(side, dir)).normalized;
            var up = Vector3.Cross(dir, side);
            float r = Mathf.Lerp(r0, r1, (float)i / (pts.Count - 1));
            for (int k = 0; k < sides; k++)
            {
                float a = k * Mathf.PI * 2 / sides;
                var n = side * Mathf.Cos(a) + up * Mathf.Sin(a);
                Add(pts[i] + n * r, c, n);
            }
        }
        for (int i = 0; i < pts.Count - 1; i++)
            for (int k = 0; k < sides; k++)
            {
                int k2 = (k + 1) % sides;
                Quad(start + i * sides + k, start + i * sides + k2, start + (i + 1) * sides + k2, start + (i + 1) * sides + k);
            }
        Ball(pts[0], Vector3.one * r0, c, 10);
        Ball(pts[pts.Count - 1], Vector3.one * r1, c, 10);
        return this;
    }

    /// <summary>Shar yuzasidagi ko'pburchak dog' (koptok naqshi, tuxum xollari).</summary>
    public MeshMaker Patch(Vector3 center, Vector3 size, Vector3 dir, float angle, int corners, Color c, float turn = 0)
    {
        dir.Normalize();
        var u = Vector3.Cross(dir, Mathf.Abs(dir.y) > 0.9f ? Vector3.right : Vector3.up).normalized;
        var v = Vector3.Cross(dir, u);
        const int rings = 4;
        int around = corners * 6, start = pos.Count;
        for (int r = 0; r <= rings; r++)
            for (int k = 0; k < around; k++)
            {
                float a = k * Mathf.PI * 2 / around, part = Mathf.PI * 2 / corners;
                float edge = Mathf.Cos(part * 0.5f) / Mathf.Cos(Mathf.Repeat(a, part) - part * 0.5f);
                float t = angle * edge * r / rings;
                var d = dir * Mathf.Cos(t) + (u * Mathf.Cos(a + turn) + v * Mathf.Sin(a + turn)) * Mathf.Sin(t);
                Add(center + Vector3.Scale(d, size) * 1.012f, c, new Vector3(d.x / size.x, d.y / size.y, d.z / size.z).normalized);
            }
        for (int r = 0; r < rings; r++)
            for (int k = 0; k < around; k++)
            {
                int n = (k + 1) % around;
                Quad(start + r * around + k, start + (r + 1) * around + k, start + (r + 1) * around + n, start + r * around + n);
            }
        return this;
    }

    /// <summary>Tekis to'rtburchak; ranglar har burchak uchun alohida (nur, kamalak, o't).</summary>
    public MeshMaker Sheet(Vector3 a, Vector3 b, Vector3 c, Vector3 d, Color ca, Color cb, Color cc, Color cd, Vector3 normal = default) => Sheet(a, b, c, d, ca, cb, cc, cd, normal, normal, normal, normal);

    public MeshMaker Sheet(Vector3 a, Vector3 b, Vector3 c, Vector3 d, Color ca, Color cb, Color cc, Color cd, Vector3 na, Vector3 nb, Vector3 nc, Vector3 nd)
    {
        int i = Add(a, ca, na);
        Add(b, cb, nb); Add(c, cc, nc); Add(d, cd, nd);
        Quad(i, i + 1, i + 2, i + 3);
        return this;
    }

    /// <summary>Ikki nishabli tom.</summary>
    public MeshMaker Roof(Vector3 at, Vector3 size, Color c)
    {
        float x = size.x * 0.5f, y = size.y, z = size.z * 0.5f;
        var p = new[] { new Vector3(-x, 0, -z), new Vector3(x, 0, -z), new Vector3(x, 0, z), new Vector3(-x, 0, z), new Vector3(0, y, -z), new Vector3(0, y, z) };
        void Tri(int a, int b, int d) { tri.Add(Add(at + p[a], c)); tri.Add(Add(at + p[b], c)); tri.Add(Add(at + p[d], c)); }
        Tri(0, 4, 1); Tri(2, 5, 3);
        Tri(0, 3, 5); Tri(0, 5, 4);
        Tri(1, 4, 5); Tri(1, 5, 2);
        Tri(0, 1, 2); Tri(0, 2, 3);
        return this;
    }

    public static Mesh PictureQuad()
    {
        var m = new Mesh { name = "Rasm" };
        m.vertices = new[] { new Vector3(-0.5f, -0.5f), new Vector3(0.5f, -0.5f), new Vector3(0.5f, 0.5f), new Vector3(-0.5f, 0.5f) };
        m.uv = new[] { new Vector2(0, 0), new Vector2(1, 0), new Vector2(1, 1), new Vector2(0, 1) };
        m.triangles = new[] { 0, 2, 1, 0, 3, 2 };
        m.RecalculateBounds();
        return m;
    }
}
