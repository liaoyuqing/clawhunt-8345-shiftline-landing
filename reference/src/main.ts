import "./styles.css"
import { mount } from "./app"

const node = document.getElementById("app")
if (!node) throw new Error("Missing #app mount node")

mount(node)
