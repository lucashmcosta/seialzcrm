import { assertEquals } from "jsr:@std/assert@1";
import { contactNameParts } from "./contact-name.ts";
Deno.test("nome completo prevalece sobre colunas divergentes", () => assertEquals(
  contactNameParts({ full_name: "Marcus Vinicius Oliveira da Silva Junior", first_name: "Marcus", last_name: "Oliveira da Silva Junior" }),
  { firstName: "Marcus", lastName: "Vinicius Oliveira da Silva Junior" }));
Deno.test("sem nome completo usa colunas", () => assertEquals(
  contactNameParts({ full_name: " ", first_name: "Ana", last_name: "Souza" }), { firstName: "Ana", lastName: "Souza" }));
