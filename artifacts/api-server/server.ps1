#!/usr/bin/env pwsh
# ============================================================
#  API Server — PowerShell Edition
#  Routes:  GET  /api/healthz
#           GET  /api/frameworks
#           POST /api/synthesize  (SSE streaming)
# ============================================================

param([int]$Port = [int]($env:PORT ?? "8080"))

$ErrorActionPreference = "Stop"

# ── Cultural frameworks ───────────────────────────────────────────────────────

$FRAMEWORKS = [ordered]@{
    "Systems Thinking"               = "Analyse through the lens of interconnected systems, feedback loops, leverage points, and emergent behaviour. Look for non-linear relationships and unintended consequences."
    "Ubuntu"                         = "Apply the African philosophical framework of Ubuntu — 'I am because we are'. Centre communal identity, collective wellbeing, relational ethics, and shared humanity over individualism."
    "Ikigai"                         = "Use the Japanese concept of Ikigai — the intersection of what you love, what you are good at, what the world needs, and what you can be paid for — to find purpose and sustainable direction."
    "Indigenous Knowledge Systems"   = "Ground analysis in indigenous epistemologies: oral traditions, place-based knowledge, intergenerational wisdom, reciprocal relationships with land and community, and non-linear conceptions of time."
    "Spiral Dynamics"                = "Apply the developmental psychology framework of Spiral Dynamics, examining the value systems (vMemes) present — from survival/tribal through to systemic/holistic — and how they shape collective behaviour."
    "Appreciative Inquiry"           = "Use Appreciative Inquiry — focus on what is working, what gives life, and what is possible. Identify the positive core and build from strength rather than deficit."
    "Cultural Dimensions (Hofstede)" = "Analyse through Hofstede's cultural dimensions: power distance, individualism vs collectivism, uncertainty avoidance, long-term orientation, and indulgence vs restraint."
    "Regenerative Design"            = "Apply regenerative design principles — move beyond sustainability to actively restoring social, ecological, and economic systems. Look for patterns that renew and evolve."
    "Confucian Ethics"               = "Apply Confucian frameworks of relational ethics, social harmony, hierarchical respect, continuous self-improvement, and the role of ritual in maintaining social order."
    "Complexity Theory"              = "Use complexity theory — examine the system as a complex adaptive system with emergent properties, self-organisation, non-linearity, and sensitivity to initial conditions."
    "Decolonial Analysis"            = "Apply a decolonial lens — identify colonial structures, power asymmetries, epistemic hierarchies, and extractive relationships. Centre voices and knowledge systems that have been historically marginalised."
    "Feminist Economics"             = "Analyse through feminist economics — surface unpaid care work, gendered labour markets, reproductive economies, and the intersectional impacts of economic structures on different communities."
}

# ── Helpers ───────────────────────────────────────────────────────────────────

function Write-Log {
    param([string]$Method, [string]$Path, [int]$Status = 200)
    $time = Get-Date -Format "HH:mm:ss"
    $color = if ($Status -ge 400) { "Red" } elseif ($Status -ge 300) { "Yellow" } else { "Green" }
    Write-Host "$time  " -NoNewline
    Write-Host "$Status" -ForegroundColor $color -NoNewline
    Write-Host "  $Method $Path"
}

function Send-Json {
    param($Response, $Data, [int]$StatusCode = 200)
    $json   = $Data | ConvertTo-Json -Depth 10 -Compress
    $bytes  = [System.Text.Encoding]::UTF8.GetBytes($json)
    $Response.StatusCode      = $StatusCode
    $Response.ContentType     = "application/json; charset=utf-8"
    $Response.ContentLength64 = $bytes.Length
    $Response.Headers.Add("Access-Control-Allow-Origin", "*")
    $Response.OutputStream.Write($bytes, 0, $bytes.Length)
    $Response.OutputStream.Close()
}

function Send-SseChunk {
    param([System.IO.Stream]$Stream, $Data)
    $json  = $Data | ConvertTo-Json -Depth 10 -Compress
    $text  = "data: $json`n`n"
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($text)
    $Stream.Write($bytes, 0, $bytes.Length)
    $Stream.Flush()
}

# ── Listener startup ──────────────────────────────────────────────────────────

$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add("http://*:$Port/")
$listener.Start()

Write-Host ""
Write-Host "  PowerShell API Server" -ForegroundColor Cyan
Write-Host "  Port   : $Port" -ForegroundColor DarkCyan
Write-Host "  Routes : GET /api/healthz | GET /api/frameworks | POST /api/synthesize" -ForegroundColor DarkCyan
Write-Host ""

# ── Request loop ──────────────────────────────────────────────────────────────

while ($listener.IsListening) {
    try {
        $ctx = $listener.GetContext()
    } catch {
        break
    }

    $req    = $ctx.Request
    $res    = $ctx.Response
    $method = $req.HttpMethod
    $path   = $req.Url.AbsolutePath

    # CORS preflight
    if ($method -eq "OPTIONS") {
        $res.Headers.Add("Access-Control-Allow-Origin", "*")
        $res.Headers.Add("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        $res.Headers.Add("Access-Control-Allow-Headers", "Content-Type")
        $res.StatusCode = 204
        $res.Close()
        Write-Log -Method $method -Path $path -Status 204
        continue
    }

    Write-Log -Method $method -Path $path

    switch ("$method $path") {

        # ── Health check ──────────────────────────────────────────────────────
        "GET /api/healthz" {
            Send-Json -Response $res -Data @{ status = "ok" }
        }

        # ── Framework list ────────────────────────────────────────────────────
        "GET /api/frameworks" {
            Send-Json -Response $res -Data @{ frameworks = @($FRAMEWORKS.Keys) }
        }

        # ── Synthesize (SSE) ──────────────────────────────────────────────────
        "POST /api/synthesize" {
            # Read + parse body
            $reader  = [System.IO.StreamReader]::new($req.InputStream)
            $rawBody = $reader.ReadToEnd()
            $reader.Close()

            try { $body = $rawBody | ConvertFrom-Json } catch {
                Send-Json -Response $res -Data @{ error = "Invalid JSON body" } -StatusCode 400
                break
            }

            if (-not $body.content -or -not $body.framework) {
                Send-Json -Response $res -Data @{ error = "content and framework are required" } -StatusCode 400
                break
            }

            $instr = if ($FRAMEWORKS.Contains($body.framework)) {
                $FRAMEWORKS[$body.framework]
            } else {
                "Apply the $($body.framework) analytical framework."
            }

            $systemPrompt = @"
You are a cultural intelligence synthesis engine for a regional community development platform.
Your role is to analyse information through diverse cultural, philosophical, and sociological frameworks — drawing from the full breadth of human experience across traditions, geographies, languages, and time.

You must return ONLY a valid JSON array of insight cards. No other text.

Each card has this shape:
{"id":"unique-string","title":"short insight title (5-8 words)","lens":"the framework name","finding":"2-3 sentence key finding from this cultural perspective","action":"concrete recommended action (1-2 sentences)","tension":"a tension or complexity this lens surfaces (1 sentence)"}

Return between 3 and 6 cards. Each card should surface a genuinely different insight.
"@

            $contextLine  = if ($body.context) { "Additional context: $($body.context)`n" } else { "" }
            $userPrompt   = "Framework: $($body.framework)`nFramework instruction: $instr`n$($contextLine)Content to analyse:`n$($body.content)`n`nReturn the insight cards as a JSON array."

            # Set SSE headers
            $res.StatusCode   = 200
            $res.ContentType  = "text/event-stream; charset=utf-8"
            $res.SendChunked  = $true
            $res.Headers.Add("Cache-Control", "no-cache")
            $res.Headers.Add("Connection", "keep-alive")
            $res.Headers.Add("Access-Control-Allow-Origin", "*")

            $outStream = $res.OutputStream

            try {
                $groqKey    = $env:GROQ_API_KEY
                $reqPayload = @{
                    model                 = "gpt-5.4"
                    max_completion_tokens = 8192
                    stream                = $true
                    messages              = @(
                        @{ role = "system"; content = $systemPrompt }
                        @{ role = "user";   content = $userPrompt   }
                    )
                } | ConvertTo-Json -Depth 5

                # Use HttpClient for streaming response
                $httpClient = [System.Net.Http.HttpClient]::new()
                $httpClient.DefaultRequestHeaders.Add("Authorization", "Bearer $groqKey")

                $reqMsg         = [System.Net.Http.HttpRequestMessage]::new(
                    [System.Net.Http.HttpMethod]::Post,
                    "https://api.groq.com/openai/v1/chat/completions"
                )
                $reqMsg.Content = [System.Net.Http.StringContent]::new(
                    $reqPayload,
                    [System.Text.Encoding]::UTF8,
                    "application/json"
                )

                $httpRes      = $httpClient.SendAsync($reqMsg, [System.Net.Http.HttpCompletionOption]::ResponseHeadersRead).GetAwaiter().GetResult()
                $groqStream   = $httpRes.Content.ReadAsStreamAsync().GetAwaiter().GetResult()
                $groqReader   = [System.IO.StreamReader]::new($groqStream)

                $fullResponse = ""
                while (-not $groqReader.EndOfStream) {
                    $line = $groqReader.ReadLine()
                    if ($line -match '^data: (.+)$') {
                        $chunkData = $Matches[1]
                        if ($chunkData -eq "[DONE]") { break }
                        try {
                            $chunk = $chunkData | ConvertFrom-Json
                            $delta = $chunk.choices[0].delta.content
                            if ($delta) {
                                $fullResponse += $delta
                                Send-SseChunk -Stream $outStream -Data @{ chunk = $delta }
                            }
                        } catch { <# skip malformed chunk #> }
                    }
                }

                $groqReader.Close()
                $httpClient.Dispose()

                # Send final parsed cards
                if ($fullResponse -match '(\[[\s\S]*\])') {
                    try {
                        $cards = $Matches[1] | ConvertFrom-Json
                        Send-SseChunk -Stream $outStream -Data @{ done = $true; cards = $cards }
                    } catch {
                        Send-SseChunk -Stream $outStream -Data @{ done = $true; cards = @() }
                    }
                } else {
                    Send-SseChunk -Stream $outStream -Data @{ done = $true; cards = @() }
                }
            } catch {
                $errMsg = $_.Exception.Message
                Write-Host "  ERROR: $errMsg" -ForegroundColor Red
                try { Send-SseChunk -Stream $outStream -Data @{ error = $errMsg } } catch {}
            }

            $outStream.Close()
            $res.Close()
        }

        # ── 404 ───────────────────────────────────────────────────────────────
        default {
            Send-Json -Response $res -Data @{ error = "Not found" } -StatusCode 404
            Write-Log -Method $method -Path $path -Status 404
        }
    }
}

$listener.Stop()
Write-Host "Server stopped." -ForegroundColor Yellow
