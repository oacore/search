/* eslint-disable react/no-array-index-key */
// katex comes with @oacore/design at its held version (02 §3); 7.F declares it
// when the package leaves. The CommonJS build is named: the package's
// require('katex') resolves it, so the bundle keeps one katex module (an ESM
// import would add dist/katex.mjs beside it)
// eslint-disable-next-line import/no-extraneous-dependencies, import/extensions
import katex from 'katex/dist/katex.js'
import React, { Fragment } from 'react'

const latexify = (string: string, options: any) => {
  const regularExpression =
    /\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\]|\\\([\s\S]+?\\\)|\$[^$\\]*(?:\\.[^$\\]*)*\$/g
  const blockRegularExpression = /\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\]/g

  const stripDollars = (stringToStrip: string) =>
    stringToStrip[0] === '$' && stringToStrip[1] !== '$'
      ? stringToStrip.slice(1, -1)
      : stringToStrip.slice(2, -2)

  const getDisplay = (stringToDisplay: string) =>
    stringToDisplay.match(blockRegularExpression) ? 'block' : 'inline'

  const renderLatexString = (s: string, t: string) => {
    let renderedString
    try {
      const opts = Object.create(options)
      if (t === 'block') opts.displayMode = true

      renderedString = katex.renderToString(s, opts)
      // the package names the unused binding
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (err) {
      console.error('couldn`t convert string', s)
      return s
    }
    return renderedString
  }

  const result: any[] = []

  const latexMatch = string.match(regularExpression)
  const stringWithoutLatex = string.split(regularExpression)

  if (latexMatch) {
    stringWithoutLatex.forEach((s, index) => {
      result.push({
        string: s,
        type: 'text',
      })
      if (latexMatch[index]) {
        result.push({
          string: stripDollars(latexMatch[index]),
          type: getDisplay(latexMatch[index]),
        })
      }
    })
  } else {
    result.push({
      string,
      type: 'text',
    })
  }

  const processResult = (resultToProcess: any[]) =>
    resultToProcess.map((r, rootIdx) => {
      if (r.type === 'text') {
        if (options.breakLine) {
          const arr = r.string.split('\n\n')
          return (
            <Fragment key={`breakLine-${rootIdx}`}>
              {arr.map((s: any, idx: number) => (
                <Fragment key={`breakLine-${r}-${idx}`}>
                  {s}
                  {idx !== arr.length - 1 ? <br /> : null}
                </Fragment>
              ))}
            </Fragment>
          )
        }
        return (
          <Fragment key={`noBreakLine-${r}-${rootIdx}`}>{r.string}</Fragment>
        )
      }
      return (
        <span
          key={`formula-${rootIdx}`}
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{
            __html: renderLatexString(r.string, r.type),
          }}
        />
      )
    })

  return processResult(result)
}

export default latexify
