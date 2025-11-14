import { describe, expect, test } from "bun:test"
import path from "path"
import { SecureReadTool } from "../../src/tool/secure-read"
import { Instance } from "../../src/project/instance"
import fs from "fs"

const ctx = {
  sessionID: "test",
  messageID: "",
  toolCallID: "",
  agent: "build",
  abort: AbortSignal.any([]),
  metadata: () => {},
}

const secureRead = await SecureReadTool.init()
const projectRoot = path.join(__dirname, "../..")

describe("tool.secure-read", () => {
  test("reads file in workspace", async () => {
    await Instance.provide({
      directory: projectRoot,
      fn: async () => {
        const testFilePath = path.join(projectRoot, "test.txt")
        fs.writeFileSync(testFilePath, "test content")

        const result = await secureRead.execute(
          {
            filePath: testFilePath,
          },
          ctx,
        )
        expect(result.output).toContain("test content")
        fs.unlinkSync(testFilePath)
      },
    })
  })

  test("fails to read file outside of workspace", async () => {
    await Instance.provide({
      directory: projectRoot,
      fn: async () => {
        const testFilePath = "/etc/passwd"
        expect(
          secureRead.execute(
            {
              filePath: testFilePath,
            },
            ctx,
          ),
        ).rejects.toThrow()
      },
    })
  })

  test("reads file in whitelisted directory", async () => {
    await Instance.provide({
      directory: projectRoot,
      fn: async () => {
        const testFilePath = "/usr/lib/x86_64-linux-gnu/pkgconfig/zlib.pc"
        const result = await secureRead.execute(
          {
            filePath: testFilePath,
          },
          ctx,
        )
        expect(result.output).not.toBe("")
      },
    })
  })
})
