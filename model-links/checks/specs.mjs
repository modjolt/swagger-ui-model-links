// A small fake pet-adoption API, served as OpenAPI 3.0.3 and as Swagger 2.0, plus a large
// OpenAPI 3.0.3 spec with 120 schemas (Swagger UI virtualizes the Schemas list from 100).
// Pet.category is a $ref, Pet.tags an array of $ref, Pet.owner -> Owner.address a nested $ref.
const schemas = (ref) => ({
  Pet: {
    type: "object", required: ["name"],
    properties: {
      id: { type: "integer", format: "int64", example: 7 },
      name: { type: "string", example: "Biscuit" },
      category: { $ref: ref("Category") },
      tags: { type: "array", items: { $ref: ref("Tag") } },
      owner: { $ref: ref("Owner") },
      status: { type: "string", enum: ["available", "pending", "adopted"] },
    },
  },
  Category: { type: "object", properties: { id: { type: "integer", example: 1 }, name: { type: "string", example: "Dogs" } } },
  Tag: { type: "object", properties: { id: { type: "integer", example: 3 }, label: { type: "string", example: "friendly" } } },
  Owner: {
    type: "object",
    properties: { id: { type: "integer", example: 42 }, displayName: { type: "string", example: "Example Owner" }, address: { $ref: ref("Address") } },
  },
  Address: {
    type: "object",
    properties: { street: { type: "string", example: "1 Example Street" }, city: { type: "string", example: "Sampletown" }, postcode: { type: "string", example: "00000" } },
  },
  ApiError: { type: "object", properties: { code: { type: "integer", example: 404 }, message: { type: "string", example: "not found" } } },
});

const o3 = (n) => `#/components/schemas/${n}`;
const j = (s) => ({ content: { "application/json": { schema: s } } });
export const oas3 = {
  openapi: "3.0.3",
  info: { title: "Pet Adoption Demo API", version: "1.0.0", description: "Fictional test API." },
  paths: {
    "/pets": {
      get: { tags: ["pets"], operationId: "listPets", summary: "List pets", responses: { 200: { description: "ok", ...j({ type: "array", items: { $ref: o3("Pet") } }) } } },
      post: { tags: ["pets"], operationId: "addPet", summary: "Add a pet", requestBody: j({ $ref: o3("Pet") }), responses: { 201: { description: "created", ...j({ $ref: o3("Pet") }) } } },
    },
    "/pets/{petId}": {
      get: { tags: ["pets"], operationId: "getPet", summary: "Get a pet", parameters: [{ name: "petId", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 200: { description: "ok", ...j({ $ref: o3("Pet") }) }, 404: { description: "missing", ...j({ $ref: o3("ApiError") }) } } },
    },
    "/owners/{ownerId}": {
      get: { tags: ["owners"], operationId: "getOwner", summary: "Get an owner", parameters: [{ name: "ownerId", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 200: { description: "ok", ...j({ $ref: o3("Owner") }) } } },
    },
  },
  components: { schemas: schemas(o3) },
};

const s2 = (n) => `#/definitions/${n}`;
export const swagger2 = {
  swagger: "2.0",
  info: { title: "Pet Adoption Demo API", version: "1.0.0", description: "Fictional test API." },
  host: "api.example.test", basePath: "/", schemes: ["https"], consumes: ["application/json"], produces: ["application/json"],
  paths: {
    "/pets": {
      get: { tags: ["pets"], operationId: "listPets", summary: "List pets", responses: { 200: { description: "ok", schema: { type: "array", items: { $ref: s2("Pet") } } } } },
      post: { tags: ["pets"], operationId: "addPet", summary: "Add a pet", parameters: [{ name: "body", in: "body", required: true, schema: { $ref: s2("Pet") } }],
        responses: { 201: { description: "created", schema: { $ref: s2("Pet") } } } },
    },
    "/pets/{petId}": {
      get: { tags: ["pets"], operationId: "getPet", summary: "Get a pet", parameters: [{ name: "petId", in: "path", required: true, type: "integer" }],
        responses: { 200: { description: "ok", schema: { $ref: s2("Pet") } }, 404: { description: "missing", schema: { $ref: s2("ApiError") } } } },
    },
    "/owners/{ownerId}": {
      get: { tags: ["owners"], operationId: "getOwner", summary: "Get an owner", parameters: [{ name: "ownerId", in: "path", required: true, type: "integer" }],
        responses: { 200: { description: "ok", schema: { $ref: s2("Owner") } } } },
    },
  },
  definitions: schemas(s2),
};

// 120 schemas: Item000 links to Item119 (a property) and Item118 (an array of them)
const big = {};
for (let i = 0; i < 120; i++) {
  const n = `Item${String(i).padStart(3, "0")}`;
  big[n] = { type: "object", properties: { id: { type: "integer", example: i }, label: { type: "string", example: `item ${i}` } } };
}
big.Item000.properties.last = { $ref: o3("Item119") };
big.Item000.properties.related = { type: "array", items: { $ref: o3("Item118") } };
export const oas3big = {
  openapi: "3.0.3",
  info: { title: "Large Demo API", version: "1.0.0", description: "Fictional test API with many schemas." },
  paths: { "/items": { get: { tags: ["items"], operationId: "listItems", summary: "List items", responses: { 200: { description: "ok", ...j({ $ref: o3("Item000") }) } } } } },
  components: { schemas: big },
};
