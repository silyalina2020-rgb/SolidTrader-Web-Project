export async function POST() {
  return new Response(JSON.stringify({ message: "API Logic Disabled" }), { status: 200 });
}

export async function GET() {
  return new Response(JSON.stringify({ message: "API Logic Disabled" }), { status: 200 });
}
