export default function Page() {
  return (
    <main>
      <h1>URL Reachability</h1>
      <p>
        POST /api/url-check with {'{ "url": "https://example.com" }'} for $0.01
        per call. The response includes reachability, HTTP status, response
        time, and the final URL after redirects.
      </p>
      <pre>{`npx agentcash@latest fetch "http://localhost:3002/api/url-check" -m POST -b "{\\"url\\":\\"https://example.com\\"}"`}</pre>
    </main>
  );
}
