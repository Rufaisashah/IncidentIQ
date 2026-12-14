
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import request from "supertest";
import app from "../src/app";
import * as incidentService from "../src/services/incidentService";

// Mock the incident service.
// Tests will not execute real PostgreSQL queries.
vi.mock("../src/services/incidentService", () => ({
  createIncident: vi.fn(),
  getAllIncidents: vi.fn(),
  getIncidentById: vi.fn(),
}));

const exampleId =
  "122981b4-966d-480b-a2ac-51fc034c28d3";

const sampleIncident = {
  id: exampleId,
  title: "Database connection timeout",
  application_name: "demo-api",
  platform: "Azure",
  environment: "production",
  description: "Cannot connect to PostgreSQL",
  severity: "high",
  status: "open",
};

describe("IncidentIQ API Tests", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  // TEST 1: Missing required title
  it("rejects an incident without a title", async () => {
    const response = await request(app)
      .post("/api/incidents")
      .send({
        application_name: "demo-api",
        platform: "Azure",
        severity: "high",
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe(
      "VALIDATION_ERROR"
    );

    expect(incidentService.createIncident)
      .not.toHaveBeenCalled();
  });

  // TEST 2: Invalid platform
  it("rejects an unsupported platform", async () => {
    const response = await request(app)
      .post("/api/incidents")
      .send({
        title: "Application error",
        application_name: "demo-api",
        platform: "AWS",
        severity: "high",
      });

    expect(response.status).toBe(400);

    expect(response.body.error.code).toBe(
      "VALIDATION_ERROR"
    );

    expect(incidentService.createIncident)
      .not.toHaveBeenCalled();
  });

  // TEST 3: Valid incident creation
  it("creates an incident successfully", async () => {
    vi.mocked(incidentService.createIncident)
      .mockResolvedValue(sampleIncident);

    const response = await request(app)
      .post("/api/incidents")
      .send({
        title: "Database connection timeout",
        application_name: "demo-api",
        platform: "Azure",
        environment: "production",
        description: "Cannot connect to PostgreSQL",
        severity: "high",
      });

    expect(response.status).toBe(201);

    expect(response.body.title).toBe(
      "Database connection timeout"
    );

    expect(incidentService.createIncident)
      .toHaveBeenCalledOnce();
  });

  // TEST 4: Get all incidents
  it("returns all incidents", async () => {
    vi.mocked(incidentService.getAllIncidents)
      .mockResolvedValue([sampleIncident]);

    const response = await request(app)
      .get("/api/incidents");

    expect(response.status).toBe(200);

    expect(response.body.items).toHaveLength(1);

    expect(response.body.items[0].title).toBe(
      "Database connection timeout"
    );
  });

  // TEST 5: Get incident by ID
  it("returns an incident by ID", async () => {
    vi.mocked(incidentService.getIncidentById)
      .mockResolvedValue(sampleIncident);

    const response = await request(app)
      .get(`/api/incidents/${exampleId}`);

    expect(response.status).toBe(200);
    expect(response.body.id).toBe(exampleId);
  });

  // TEST 6: Incident not found
  it("returns 404 if incident does not exist", async () => {
    vi.mocked(incidentService.getIncidentById)
      .mockResolvedValue(null);

    const response = await request(app)
      .get(`/api/incidents/${exampleId}`);

    expect(response.status).toBe(404);

    expect(response.body.error.code).toBe(
      "NOT_FOUND"
    );
  });

  // TEST 7: Invalid incident ID
  it("rejects an invalid incident ID", async () => {
    const response = await request(app)
      .get("/api/incidents/123");

    expect(response.status).toBe(400);

    expect(response.body.error.code).toBe(
      "VALIDATION_ERROR"
    );
  });
});
