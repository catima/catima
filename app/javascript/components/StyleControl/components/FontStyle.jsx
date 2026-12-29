import 'es6-shim';
import React from 'react';

const FontStyle = (props) => {
  const {
    fontWeight,
    fontStyle,
    textDecoration,
    onChange,
  } = props

  const bold = fontWeight === 'bold'
  const italic = fontStyle === 'italic'
  const underline = textDecoration === 'underline'

  function _handleBoldChange(e) {
    onChange({fontWeight: bold ? 'normal' : 'bold'});
  }

  function _handleItalicChange(e) {
    onChange({fontStyle: italic ? 'normal' : 'italic'});
  }

  function _handleUnderlineChange(e) {
    onChange({textDecoration: underline ? 'none' : 'underline'});
  }

  return (
    <div className="btn-group" role="group" aria-label="Font style">
      <button type="button" onClick={_handleBoldChange} data-active={bold} className="btn btn-sm btn-outline-secondary">
        <b>B</b></button>
      <button type="button" onClick={_handleItalicChange} data-active={italic}
              className="btn btn-sm btn-outline-secondary"><i>I</i></button>
      <button type="button" onClick={_handleUnderlineChange} data-active={underline}
              className="btn btn-sm btn-outline-secondary"><u>U</u></button>
    </div>
  )
};

export default FontStyle;
