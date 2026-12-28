import 'es6-shim';
import React, {useEffect, useId} from 'react';

const FontColorButton = (props) => {
  const {
    onChange,
    name,
    value
  } = props

  const colorInputId = useId()

  useEffect(() => {
    $('#' + colorInputId).minicolors({
      theme: 'bootstrap',
      change: function (value, opacity) {
        onChange(value);
      }
    })
  }, [])

  return (
    <div className="colorButtonWrapper">
      {name}
      <div className="colorButton">
        <input id={colorInputId} type="hidden" value={value} className="form-control"/>
      </div>
    </div>
  );
}

export default FontColorButton;
