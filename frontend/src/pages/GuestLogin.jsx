import { useState } from "react"
import { Link } from "react-router-dom"
import { API_BASE_URL } from "../config"

export default function GuestLogin() {
  const [state, setState] = useState("idle")
  async function enter() {
    setState("loading")
    try {
      const response = await fetch(API_BASE_URL + "/api/auth/guest", { method: "POST" })
      if (!response.ok) throw new Error()
      const { token, user } = await response.json()
      sessionStorage.setItem("token", token)
      sessionStorage.setItem("userId", user.id)
      sessionStorage.setItem("username", user.username)
      window.location.replace("/home")
    } catch {
      setState("error")
    }
  }
  return (
    <section className="container mx-auto py-5 text-center" style={{ maxWidth: 480 }}>
      <div className="card shadow-sm p-4 mt-5">
        <h1 className="h3 fw-bold">Explore CHAUTARI</h1>
        <p className="text-muted my-3">Read sample discussions, search for topics and react to posts. Reactions are shared and reset when the server restarts.</p>
        <button className="btn btn-primary rounded-pill" onClick={enter} disabled={state === "loading"}>
          {state === "loading" ? "Opening the feed…" : "Continue as guest"}
        </button>
        <small role="status" className="my-3">{state === "error" ? "The feed didn’t load. Please try again." : "No account needed. The first visit may take a minute."}</small>
        <Link to="/">Back to CHAUTARI</Link>
      </div>
    </section>
  )
}
