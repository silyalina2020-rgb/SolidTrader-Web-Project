export const prerender = false;

export async function POST() {
  return new Response(JSON.stringify({ 
    success: true, 
    url: "https://images.unsplash.com/photo-1611974717482-58a00f244832?auto=format&fit=crop&q=80&w=1200", 
    message: "UI Prototype: Image Upload Mocked" 
  }), { status: 200 });
}
