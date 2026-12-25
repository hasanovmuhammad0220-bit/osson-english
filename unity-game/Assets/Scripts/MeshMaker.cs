using System.Collections.Generic;
using UnityEngine;

/// <summary>3D shakllarni kod bilan yasaydi: tashqi model fayli kerak emas, o'yin yengil bo'ladi.</summary>
public class MeshMaker
{
    readonly List<Vector3> pos = new List<Vector3>();
    readonly List<Color> col = new List<Color>();
    readonly List<int> tri = new List<int>();

    public Mesh Build(string name)
    {
        var m = new Mesh { name = name };
        m.SetVertices(pos);
        m.SetColors(col);
        m.SetTriangles(tri, 0);
        m.RecalculateNormals();
        m.RecalculateBounds();
        return m;
    }

    int Add(Vector3 p, Color c)
    {
        pos.Add(p);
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
        int start = pos.Count;
        for (int i = 0; i < profile.Length; i++)
            for (int s = 0; s < seg; s++)
            {
                float a = s * Mathf.PI * 2 / seg;
                var dir = new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a));
                float wob = 1 + noise * (Mathf.PerlinNoise(seed + dir.x * 1.3f + 5, seed + dir.z * 1.3f + 5) * 2 - 1)
                              + noise * 0.45f * (Mathf.PerlinNoise(seed + dir.x * 4 + 9, i * 0.7f + dir.z * 4 + 9) * 2 - 1);
                Add(at + dir * (profile[i].x * wob) + Vector3.up * profile[i].y, colors[i]);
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
                Add(at + Vector3.Scale(d, size), c);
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
                Quad(start + k * ring + i, start + (k + 1) * ring + i, start + (k + 1) * ring + n, start + k * ring + n);
            }
        Cap(start, ring, new Vector3(0, 0, -b), c, false);
        Cap(start + bevel * ring, ring, new Vector3(0, 0, b), c, true);
        return this;
    }

    void Cap(int ringStart, int ring, Vector3 center, Color c, bool flip)
    {
        int first = pos.Count; // alohida cho'qqilar: old yuza tekis yoritilsin
        for (int i = 0; i < ring; i++) Add(pos[ringStart + i], c);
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
