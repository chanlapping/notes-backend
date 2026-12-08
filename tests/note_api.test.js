const supertest = require("supertest");
const app = require("../app");
const { test, after, beforeEach, describe } = require("node:test");
const { default: mongoose } = require("mongoose");
const assert = require("node:assert");
const Note = require("../models/note");
const helper = require("./test_helper");

const api = supertest(app);

describe("when there are initially some notes saved", () => {
  beforeEach(async () => {
    await Note.deleteMany({});
    await Note.insertMany(helper.initialNotes);
  });

  test("notes are returned as json", async () => {
    await api
      .get("/api/notes")
      .expect(200)
      .expect("Content-Type", /application\/json/);
  });

  test("all notes are returned", async () => {
    const response = await api.get("/api/notes");
    assert.strictEqual(response.body.length, helper.initialNotes.length);
  });

  test("a specific note is included in the returned notes", async () => {
    const response = await api.get("/api/notes");
    const contents = response.body.map((note) => note.content);
    assert(contents.includes("HTML is easy"));
  });

  describe("viewing a specific note", () => {
    test("succeeds with a valid id", async () => {
      const notesAtStart = await helper.notesInDB();
      const noteToView = notesAtStart[0];

      const resultNote = await api
        .get(`/api/notes/${noteToView.id}`)
        .expect(200)
        .expect("Content-Type", /application\/json/);
      assert.deepStrictEqual(resultNote.body, noteToView);
    });

    test("fails with status code 404 if note does not exist", async () => {
      const validNonExisitngId = await helper.nonExistingId();
      await api.get(`/api/notes/${validNonExisitngId}`).expect(404);
    });

    test("fails with status code 400 if id is invalid", async () => {
      await api.get(`/api/notes/abcd`).expect(400);
    });
  });

  describe("addition of a new note", () => {
    test("succeeds with valid data", async () => {
      const newNote = {
        content: "async/await simplifies making async calls",
        important: true,
      };

      await api
        .post("/api/notes")
        .send(newNote)
        .expect(201)
        .expect("Content-Type", /application\/json/);

      const notesAtEnd = await helper.notesInDB();

      const contents = notesAtEnd.map((note) => note.content);

      assert.strictEqual(notesAtEnd.length, helper.initialNotes.length + 1);
      assert(contents.includes("async/await simplifies making async calls"));
    });

    test("fails with status code 400 if data invalid", async () => {
      const newNote = {
        important: true,
      };

      await api.post("/api/notes").send(newNote).expect(400);

      const notesAtEnd = await helper.notesInDB();

      assert.strictEqual(notesAtEnd.length, helper.initialNotes.length);
    });
  });

  describe("deletion of a note", () => {
    test("succeeds with status code 204 if id is valid", async () => {
      const notesAtStart = await helper.notesInDB();
      const noteToDelete = notesAtStart[0];

      await api.delete(`/api/notes/${noteToDelete.id}`).expect(204);

      const notesAtEnd = await helper.notesInDB();

      const ids = notesAtEnd.map((note) => note.id);
      assert(!ids.includes(noteToDelete.id));
      assert.strictEqual(notesAtEnd.length, notesAtStart.length - 1);
    });
  });
});

after(async () => {
  await mongoose.connection.close();
});
