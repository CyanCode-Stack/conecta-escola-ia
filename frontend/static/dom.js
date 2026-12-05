(function () {
  // Valores da API são tratados como texto para evitar que dados salvos virem HTML executável.
  function makeCell(value, className) {
    const cell = document.createElement('td');
    if (className) cell.className = className;
    cell.textContent = value == null ? '' : String(value);
    return cell;
  }

  function emptyRow(message) {
    const row = document.createElement('tr');
    const cell = makeCell(message, 'empty-cell');
    cell.colSpan = 4;
    row.append(cell);
    return row;
  }

  function renderAccessRows(target, records, emptyMessage, append) {
    const fragment = document.createDocumentFragment();
    if (!records.length) {
      if (append) return;
      fragment.append(emptyRow(emptyMessage || 'Nenhuma movimentação encontrada.'));
      target.replaceChildren(fragment);
      return;
    }

    records.forEach((record) => {
      const row = document.createElement('tr');
      const timestamp = record.registrado_em || record.ocorrido_em || '';
      row.append(makeCell(String(timestamp).slice(0, 16)));
      row.append(makeCell(record.nome, 'person-cell'));
      const category = document.createElement('td');
      const categoryBadge = document.createElement('span');
      categoryBadge.className = 'type-pill';
      categoryBadge.textContent = record.tipo_pessoa == null ? '' : String(record.tipo_pessoa);
      category.append(categoryBadge);
      row.append(category);

      const movementCell = document.createElement('td');
      const movement = document.createElement('span');
      const movementValue = record.movimento === 'entrada' || record.movimento === 'saida' ? record.movimento : '';
      movement.className = `movement${movementValue ? ` movement-${movementValue}` : ''}`;
      movement.textContent = movementValue || (record.movimento == null ? '' : String(record.movimento));
      movementCell.append(movement);
      row.append(movementCell);
      fragment.append(row);
    });
    if (append) target.append(fragment);
    else target.replaceChildren(fragment);
  }

  function renderStudentOptions(select, students) {
    const options = students.map((student) => {
      const turma = student.turma || student.turma_nome || student.turma_id;
      const label = `${student.nome == null ? '' : String(student.nome)}${turma == null ? '' : ` — ${String(turma)}`}`;
      const option = new Option(label, String(student.id));
      option.dataset.matriculaSiepe = student.matricula_siepe == null ? '' : String(student.matricula_siepe);
      return option;
    });
    if (!options.length) options.push(new Option('Cadastre um aluno primeiro', ''));
    select.replaceChildren(...options);
  }

  function renderClassOptions(select, classes) {
    const options = classes.map((schoolClass) => new Option(
      `${schoolClass.nome == null ? '' : String(schoolClass.nome)}${schoolClass.curso ? ` — ${String(schoolClass.curso)}` : ''}`,
      String(schoolClass.id)
    ));
    if (!options.length) options.push(new Option('Cadastre ou importe uma turma primeiro', ''));
    select.replaceChildren(...options);
  }

  function showMessage(element, message, kind) {
    element.textContent = message;
    element.className = `notice ${kind || ''}`.trim();
  }

  window.ConectaDom = Object.freeze({ renderAccessRows, renderStudentOptions, renderClassOptions, showMessage, emptyRow });
})();
