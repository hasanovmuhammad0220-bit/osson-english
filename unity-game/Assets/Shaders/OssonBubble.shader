// Sovun pufagi: chetlari kamalakdek tovlanadi, ustida quyosh yaltirashi bor. _Fill — ichki rangli to'ldirish.
Shader "Osson/Bubble"
{
    Properties
    {
        _Tint ("Rang", Color) = (1,1,1,1)
        _Fill ("Ichki rang", Range(0,1)) = 0
        _Fade ("Ko'rinish", Range(0,1)) = 1
    }
    SubShader
    {
        Tags { "RenderPipeline"="UniversalPipeline" "RenderType"="Transparent" "Queue"="Transparent" }
        Pass
        {
            Tags { "LightMode"="UniversalForward" }
            Blend One OneMinusSrcAlpha
            ZWrite Off
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
            CBUFFER_START(UnityPerMaterial)
                half4 _Tint;
                half _Fill;
                half _Fade;
            CBUFFER_END
            struct Attributes { float4 positionOS : POSITION; float3 normalOS : NORMAL; };
            struct Varyings { float4 positionCS : SV_POSITION; float3 positionWS : TEXCOORD0; half3 normalWS : TEXCOORD1; };

            Varyings vert(Attributes v)
            {
                Varyings o;
                o.positionWS = TransformObjectToWorld(v.positionOS.xyz);
                o.positionCS = TransformWorldToHClip(o.positionWS);
                o.normalWS = TransformObjectToWorldNormal(v.normalOS);
                return o;
            }

            half4 frag(Varyings i) : SV_Target
            {
                half3 n = normalize(i.normalWS);
                half3 view = GetWorldSpaceNormalizeViewDir(i.positionWS);
                half facing = saturate(dot(n, view));
                half edge = pow(1.0 - facing, 2.5);

                // Ichki qatlam: rasm orqasidagi yorug' rangli fon
                half3 inside = lerp(half3(1, 1, 1), _Tint.rgb, 0.25 + 0.75 * (1.0 - facing));
                half insideA = _Fill * lerp(0.62, 0.9, 1.0 - facing);

                // Tashqi qatlam: kamalak chet va ikki yaltirash
                half3 rainbow = 0.5 + 0.5 * cos(6.2831 * (facing * 1.4 + n.y * 0.35 + _Time.y * 0.08 + half3(0.0, 0.33, 0.67)));
                half3 rimCol = lerp(_Tint.rgb, rainbow, 0.45) + 0.15;
                half rimA = edge * 0.85;
                Light sun = GetMainLight();
                half s1 = smoothstep(0.955, 0.985, dot(n, normalize(sun.direction + view * 1.1)));
                half s2 = smoothstep(0.985, 0.997, dot(n, normalize(half3(0.55, -0.6, -1.0)))) * 0.5;
                half spec = saturate(s1 * 0.9 + s2);

                half shell = 1.0 - _Fill;
                half3 rgb = inside * insideA + shell * (rimCol * rimA + spec);
                half a = saturate(insideA + shell * (rimA + spec));
                return half4(rgb, a) * _Fade;
            }
            ENDHLSL
        }
    }
}
