Shader "Osson/Sky"
{
    Properties
    {
        _Top ("Tepa", Color) = (0.16,0.45,0.93,1)
        _Mid ("O'rta", Color) = (0.50,0.80,1,1)
        _Low ("Past", Color) = (1,0.90,0.78,1)
        _SunDir ("Quyosh yo'nalishi", Vector) = (0.3,0.4,1,0)
    }
    SubShader
    {
        Tags { "Queue"="Background" "RenderType"="Background" "PreviewType"="Skybox" "RenderPipeline"="UniversalPipeline" }
        Cull Off ZWrite Off
        Pass
        {
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            CBUFFER_START(UnityPerMaterial)
                half4 _Top; half4 _Mid; half4 _Low; float4 _SunDir;
            CBUFFER_END
            struct Varyings { float4 positionCS : SV_POSITION; float3 dir : TEXCOORD0; };
            Varyings vert(float4 p : POSITION) { Varyings o; o.positionCS = TransformObjectToHClip(p.xyz); o.dir = p.xyz; return o; }
            half4 frag(Varyings i) : SV_Target
            {
                float3 d = normalize(i.dir);
                half3 c = lerp(_Low.rgb, _Mid.rgb, smoothstep(-0.28, 0.06, d.y));
                c = lerp(c, _Top.rgb, smoothstep(0.02, 0.45, d.y));
                half s = saturate(dot(d, normalize(_SunDir.xyz)));
                c += half3(1.0, 0.86, 0.55) * (pow(s, 24.0) * 0.28 + pow(s, 420.0) * 0.8);
                return half4(c, 1);
            }
            ENDHLSL
        }
    }
}
