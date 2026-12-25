// Yumshoq, yaltiroq "o'yinchoq" ko'rinishi: rang mesh cho'qqilaridan olinadi, bitta quyosh va uning soyasi bor.
Shader "Osson/Soft"
{
    Properties
    {
        _BaseColor ("Rang", Color) = (1,1,1,1)
        _Gloss ("Yaltirash", Range(0,1)) = 0.2
        _Rim ("Chet yorug'ligi", Range(0,1)) = 0.25
        _Glow ("Nurlanish", Range(0,1)) = 0
        _Haze ("Havo tumani", Range(0,1)) = 1
    }
    SubShader
    {
        Tags { "RenderPipeline"="UniversalPipeline" "RenderType"="Opaque" "Queue"="Geometry" }

        HLSLINCLUDE
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
        #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"
        CBUFFER_START(UnityPerMaterial)
            half4 _BaseColor;
            half _Gloss;
            half _Rim;
            half _Glow;
            half _Haze;
        CBUFFER_END
        ENDHLSL

        Pass
        {
            Name "ForwardLit"
            Tags { "LightMode"="UniversalForward" }
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS
            #pragma multi_compile_fragment _ _SHADOWS_SOFT

            struct Attributes { float4 positionOS : POSITION; float3 normalOS : NORMAL; half4 color : COLOR; };
            struct Varyings { float4 positionCS : SV_POSITION; float3 positionWS : TEXCOORD0; half3 normalWS : TEXCOORD1; half4 color : COLOR; };

            Varyings vert(Attributes v)
            {
                Varyings o;
                o.positionWS = TransformObjectToWorld(v.positionOS.xyz);
                o.positionCS = TransformWorldToHClip(o.positionWS);
                o.normalWS = TransformObjectToWorldNormal(v.normalOS);
                o.color = v.color;
                return o;
            }

            half4 frag(Varyings i) : SV_Target
            {
                half3 n = normalize(i.normalWS);
                half3 view = GetWorldSpaceNormalizeViewDir(i.positionWS);
                Light sun = GetMainLight(TransformWorldToShadowCoord(i.positionWS));
                half3 albedo = i.color.rgb * _BaseColor.rgb;

                half ndl = dot(n, sun.direction);
                half wrap = saturate(ndl * 0.6 + 0.4);
                half lit = wrap * lerp(0.25, 1.0, sun.shadowAttenuation);
                half3 sky = half3(0.42, 0.60, 0.92);
                half3 ground = half3(0.40, 0.34, 0.46);
                half3 ambient = lerp(ground, sky, n.y * 0.5 + 0.5) * 0.72;

                half3 col = albedo * (sun.color * lit + ambient);
                half3 h = normalize(sun.direction + view);
                half spec = pow(saturate(dot(n, h)), lerp(12.0, 90.0, _Gloss)) * _Gloss * sun.shadowAttenuation;
                half rim = pow(1.0 - saturate(dot(n, view)), 3.0) * _Rim;
                col += spec * sun.color + rim * half3(0.75, 0.88, 1.0) + albedo * _Glow;

                float dist = distance(i.positionWS, _WorldSpaceCameraPos);
                half haze = saturate((dist - 30.0) / 70.0) * _Haze * 0.75;
                col = lerp(col, half3(0.56, 0.80, 0.98), haze);
                return half4(col, 1);
            }
            ENDHLSL
        }

        Pass
        {
            Name "ShadowCaster"
            Tags { "LightMode"="ShadowCaster" }
            ZWrite On ZTest LEqual ColorMask 0
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            float3 _LightDirection;
            struct Attributes { float4 positionOS : POSITION; float3 normalOS : NORMAL; };
            float4 vert(Attributes v) : SV_POSITION
            {
                float3 ws = TransformObjectToWorld(v.positionOS.xyz);
                float3 n = TransformObjectToWorldNormal(v.normalOS);
                return ApplyShadowClamping(TransformWorldToHClip(ApplyShadowBias(ws, n, _LightDirection)));
            }
            half4 frag() : SV_Target { return 0; }
            ENDHLSL
        }
    }
}
