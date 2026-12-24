import { createMemo, For, Show } from "solid-js"
import { getFilename } from "@opencode-ai/core/util/path"
import { TextShimmer } from "@opencode-ai/ui/text-shimmer"
import { useData } from "../../../context"
import { useDialog } from "../../../context/dialog"
import { useI18n } from "../../../context/i18n"
import { BasicTool } from "../../basic-tool"
import { ImagePreview } from "../../image-preview"
import { Markdown } from "../../markdown"
import { useToolApproval } from "../../tool-approval"
import { busy } from "../../tool-utils"
import type { BuiltinToolRendererDeps } from "../tool-renderers"
import {
  ToolLoadedFile,
  ToolMetaLine,
  ToolTriggerRow,
  WebfetchMeta,
} from "../tool-primitives"
import { relativizeProjectPath, urls } from "../utils"

export function registerReadSearchToolRenderers(
  deps: Pick<BuiltinToolRendererDeps, "ToolRegistry" | "getDirectory" | "ExaOutput">,
) {
  const { ToolRegistry, getDirectory, ExaOutput } = deps

  ToolRegistry.register({
    name: "read",
    render(props) {
      const data = useData()
      const i18n = useI18n()
      const dialog = useDialog()
      const args: string[] = []
      if (props.input.offset) args.push("offset=" + props.input.offset)
      if (props.input.limit) args.push("limit=" + props.input.limit)
      const loaded = createMemo(() => {
        const value = props.metadata.loaded
        if (!value || !Array.isArray(value)) return []
        return value.filter((p): p is string => typeof p === "string")
      })
      const pending = createMemo(() => busy(props.status))
      const images = createMemo(() => (props.attachments ?? []).filter((f) => f.mime.startsWith("image/") && f.url))
      const preview = (url: string, alt?: string) => dialog.show(() => <ImagePreview src={url} alt={alt} />)
      // Read is high-frequency and low-risk, so details stay hidden unless the target was outside
      // the workspace, in which case the approval reason explains what looks like an "agent escape".
      const approval = useToolApproval()
      return (
        <>
          <BasicTool
            hideDetails={!approval()?.approval.outsideWorkspace}
            {...props}
            icon="glasses"
            trigger={
              <ToolTriggerRow
                title={i18n.t("ui.tool.read")}
                pending={pending()}
                subtitle={props.input.filePath ? getFilename(props.input.filePath) : ""}
                args={args}
                onClick={
                  data.openFile && props.input.filePath
                    ? (event) => {
                        event.stopPropagation()
                        data.openFile!(props.input.filePath)
                      }
                    : undefined
                }
              />
            }
          />
          <For each={loaded()}>
            {(filepath) => (
              <ToolLoadedFile
                text={`${i18n.t("ui.tool.loaded")} ${relativizeProjectPath(filepath, data.directory)}`}
                onClick={data.openFile ? () => data.openFile!(filepath) : undefined}
              />
            )}
          </For>
          <Show when={images().length > 0}>
            <div data-slot="tool-read-images">
              <For each={images()}>
                {(file) => (
                  <div data-slot="tool-read-image" onClick={() => preview(file.url, file.filename)}>
                    <img
                      data-slot="tool-read-image-img"
                      src={file.url}
                      alt={file.filename ?? i18n.t("ui.message.attachment.alt")}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                )}
              </For>
            </div>
          </Show>
        </>
      )
    },
  })

  ToolRegistry.register({
    name: "list",
    render(props) {
      const i18n = useI18n()
      const pending = createMemo(() => busy(props.status))
      return (
        <BasicTool
          {...props}
          icon="bullet-list"
          trigger={
            <ToolTriggerRow
              title={i18n.t("ui.tool.list")}
              pending={pending()}
              subtitle={getDirectory(props.input.path)}
            />
          }
        >
          <Show when={props.output}>
            {(output) => (
              <div data-component="tool-output" data-variant="preview" data-scrollable>
                <Markdown text={output()} />
              </div>
            )}
          </Show>
        </BasicTool>
      )
    },
  })

  ToolRegistry.register({
    name: "glob",
    render(props) {
      const i18n = useI18n()
      const pending = createMemo(() => busy(props.status))
      return (
        <BasicTool
          {...props}
          icon="magnifying-glass-menu"
          trigger={
            <ToolTriggerRow
              title={i18n.t("ui.tool.glob")}
              pending={pending()}
              subtitle={getDirectory(props.input.path)}
              args={props.input.pattern ? ["pattern=" + props.input.pattern] : []}
            />
          }
        >
          <Show when={props.output}>
            {(output) => (
              <div data-component="tool-output" data-variant="preview" data-scrollable>
                <Markdown text={output()} />
              </div>
            )}
          </Show>
        </BasicTool>
      )
    },
  })

  ToolRegistry.register({
    name: "grep",
    render(props) {
      const i18n = useI18n()
      const data = useData()
      const args: string[] = []
      if (props.input.pattern) args.push("pattern=" + props.input.pattern)
      if (props.input.include) args.push("include=" + props.input.include)
      const pending = createMemo(() => busy(props.status))
      return (
        <BasicTool
          {...props}
          icon="magnifying-glass-menu"
          trigger={
            <ToolTriggerRow
              title={i18n.t("ui.tool.grep")}
              pending={pending()}
              subtitle={relativizeProjectPath(props.input.path, data.directory)}
              args={args}
            />
          }
        >
          <Show when={props.output}>
            {(output) => (
              <div data-component="tool-output" data-variant="preview" data-scrollable>
                <Markdown text={output()} />
              </div>
            )}
          </Show>
        </BasicTool>
      )
    },
  })

  ToolRegistry.register({
    name: "webfetch",
    render(props) {
      const i18n = useI18n()
      const pending = createMemo(() => busy(props.status))
      const url = createMemo(() => {
        const value = props.input.url
        if (typeof value !== "string") return ""
        return value
      })
      return (
        <BasicTool
          hideDetails
          {...props}
          icon="window-cursor"
          trigger={
            <div data-slot="basic-tool-tool-info-structured">
              <div data-slot="basic-tool-tool-info-main">
                <span data-slot="basic-tool-tool-title">
                  <TextShimmer text={i18n.t("ui.tool.webfetch")} active={pending()} />
                </span>
                <Show when={url()}>{(value) => <WebfetchMeta url={value()} />}</Show>
              </div>
            </div>
          }
        />
      )
    },
  })

  ToolRegistry.register({
    name: "websearch",
    render(props) {
      const i18n = useI18n()
      const query = createMemo(() => {
        const value = props.input.query
        if (typeof value !== "string") return ""
        return value
      })

      return (
        <BasicTool
          {...props}
          icon="window-cursor"
          trigger={{
            title: i18n.t("ui.tool.websearch"),
            subtitle: query(),
            subtitleClass: "exa-tool-query",
          }}
        >
          <ExaOutput output={props.output} />
        </BasicTool>
      )
    },
  })

  ToolRegistry.register({
    name: "codesearch",
    render(props) {
      const i18n = useI18n()
      const query = createMemo(() => {
        const value = props.input.query
        if (typeof value !== "string") return ""
        return value
      })

      return (
        <BasicTool
          {...props}
          icon="code"
          trigger={{
            title: i18n.t("ui.tool.codesearch"),
            subtitle: query(),
            subtitleClass: "exa-tool-query",
          }}
        >
          <ExaOutput output={props.output} />
        </BasicTool>
      )
    },
  })

}
